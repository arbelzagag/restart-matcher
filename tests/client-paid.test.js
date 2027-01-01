// ״הלקוח שילם״: הפנייה הושלמה ויוצאת מהלוח, אפשר להחזיר אותה, והכול נרשם ביומן.
import { describe, it, expect, vi } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment } from "./support/scenario.js";
import { adminClientPaidAt, adminSetClientPaid } from "@/lib/client-paid-fns";
import { adminAttention, adminListActivity } from "@/lib/activity-log-fns";
import { listOpportunityViews } from "@/lib/views.server";
import { lecturesPage } from "@/lib/lectures.server";
import { saveRecord } from "@/lib/schema/writer.server";
import { SYNCED_FIELDS } from "@/lib/monday/sales-map";
import { recentDone } from "@/lib/board-cards";

const held = { ...awaitingAssignment, operational_status: "completed", assigned_lecturer_id: "lec_a", confirmed_datetime: "2026-12-10T10:00:00",
  lecturer_payment_status: "pending", completed_at: "2026-12-10T12:00:00.000Z", actual_attendees: 70 };
const setup = (over = {}, extra = {}) => {
  const fake = inquiryScenario({ opportunity: { ...held, created_date: "2026-12-06T08:00:00Z", ...over }, extra });
  const ctx = fake.contextFor(ADMIN);
  return {
    fake, ctx,
    set: (closed, more = {}) => adminSetClientPaid({ data: { id: "opp_1", closed, ...more }, context: ctx }),
    status: () => fake.row("Opportunity", "opp_1").client_payment_status,
    view: async () => (await listOpportunityViews(fake.service))[0],
  };
};
const admin = { userId: "user_admin", isAdmin: true };

describe("הלקוח שילם", () => {
  it("סימון: הפנייה הושלמה, נשארת ״התקיימה״ ויוצאת מהלוח; ביטול מחזיר אותה", async () => {
    const t = setup();
    expect((await t.view()).closed).toBe(false);
    expect(await t.set(true)).toEqual({ ok: true, changed: true, previous: "pending" });
    expect(t.status()).toBe("paid");
    expect(await t.view()).toMatchObject({ closed: true, opStatus: "completed", boardState: "done" });
    expect(await t.set(false)).toMatchObject({ ok: true, previous: "paid" });
    expect(t.status()).toBe("pending");
    expect((await t.view()).closed).toBe(false);
  });

  it("הביטול המיידי מחזיר את הסטטוס המדויק שהיה (נשלחה חשבונית)", async () => {
    const t = setup({ client_payment_status: "invoiced" });
    const { previous } = await t.set(true);
    await t.set(false, { restoreTo: previous });
    expect(t.status()).toBe("invoiced");
  });

  it("ללא חיוב: ״סיום טיפול״ סוגר, וחזרה ללוח מחזירה ל״לא נדרש״", async () => {
    const t = setup({ quoted_amount: null, no_client_charge: true, client_payment_status: "not_required" });
    expect((await t.view()).closed).toBe(false);
    await t.set(true);
    expect((await t.view()).closed).toBe(true);
    await t.set(false);
    expect(t.status()).toBe("not_required");
  });

  it("ללא חיוב שהסתיימה ונקבע לה מחיר: חוזרת ל״ממתין לתשלום״", async () => {
    const t = setup({ quoted_amount: null, no_client_charge: true });
    await t.set(true);
    await saveRecord({ service: t.fake.service, entity: "Opportunity", id: "opp_1", data: { no_client_charge: false, quoted_amount: 2000 }, actor: admin });
    expect(t.status()).toBe("pending");
  });

  it("חזרה מ״התקיימה״ למתוכננת פותחת את הסימון מחדש", async () => {
    const t = setup();
    await t.set(true);
    const res = await saveRecord({ service: t.fake.service, entity: "Opportunity", id: "opp_1", data: { operational_status: "assigned", actual_attendees: null }, actor: admin });
    expect(res.ok).toBe(true);
    expect(t.status()).toBe("pending");
  });

  it("תאריך הסימון בתיק הפנייה: מהיומן, רק כשהפנייה הושלמה, ורק למנהל", async () => {
    const t = setup();
    const paidAt = (context = t.ctx) => adminClientPaidAt({ data: { id: "opp_1" }, context });
    expect(await paidAt()).toEqual({ at: null });
    await t.set(true);
    const row = t.fake.rows("ActivityLog").find((r) => r.fields.includes("client_payment_status"));
    expect(row.created_date).toBeTruthy();
    expect(await paidAt()).toEqual({ at: row.created_date });
    await t.set(false);
    expect(await paidAt()).toEqual({ at: null });
    await expect(paidAt(t.fake.contextFor(STAFF))).rejects.toThrow("Forbidden");
  });

  it("רק אחרי שההרצאה התקיימה, ורק מנהל", async () => {
    const early = setup({ operational_status: "assigned", completed_at: null, actual_attendees: null });
    expect((await early.set(true)).errors._form).toContain("אחרי שההרצאה התקיימה");
    const t = setup();
    await expect(adminSetClientPaid({ data: { id: "opp_1", closed: true }, context: t.fake.contextFor(STAFF) })).rejects.toThrow("Forbidden");
    expect(t.status()).toBe("pending");
  });

  it("לחיצה כפולה: אין שמירה נוספת ואין שורה כפולה ביומן", async () => {
    const t = setup();
    await t.set(true);
    expect(await t.set(true)).toMatchObject({ ok: true, changed: false });
    expect(t.fake.rows("ActivityLog")).toHaveLength(1);
  });

  it("אם Base44 התעלם מהערך בשקט: הודעת שגיאה, ולא ״סומן״", async () => {
    const t = setup();
    const real = t.fake.service.entities;
    t.fake.service.entities = new Proxy({}, { get: (_, n) => {
      const e = real[n];
      return n === "Opportunity" ? { ...e, update: (id, { client_payment_status: _drop, ...rest }) => e.update(id, rest) } : e;
    } });
    const res = await t.set(true);
    expect(res.ok).toBe(false);
    expect(res.errors._form).toContain("לא נשמר");
  });

  it("היומן: סימון וביטול מוצגים עם מי ומתי, ולא כשורות טכניות", async () => {
    const t = setup({}, { User: [{ id: "user_admin", full_name: "ניר" }] });
    await t.set(true);
    await t.set(false);
    const log = await adminListActivity({ data: { opportunityId: "opp_1" }, context: t.ctx });
    expect(log.map((r) => r.summary)).toEqual(["סימון התשלום בוטל. הפנייה חזרה ללוח", "סומן שהלקוח שילם. הפנייה הושלמה ויצאה מהלוח"]);
    for (const r of log) {
      expect(r).toMatchObject({ category: "price", quiet: false, kind: "admin", who: "ניר" });
      expect(r.at).toBeTruthy();
    }
  });

  it("משוב שהגיע אחרי שהפנייה הושלמה מופיע ב״דורש תשומת לב״", async () => {
    const t = setup();
    await t.set(true);
    t.fake.insert("LectureFeedback", { opportunity_id: "opp_1", token: "t", sent_at: "2026-12-11T08:00:00Z", submitted_at: "2026-12-12T08:00:00Z", rating: 5 });
    expect((await adminAttention({ context: t.ctx })).find((i) => i.kind === "feedback_new")).toMatchObject({ opportunityId: "opp_1" });
  });

  it("מאנדי: שדה התשלום לא מסונכרן, כך שהסימון לא כותב לבורד", () => {
    expect(SYNCED_FIELDS).not.toContain("client_payment_status");
  });
});

describe("רשימת ״הושלמו״ והלוח", () => {
  it("״הושלמו״ מציגה רק הרצאות שנסגרו; ״התקיימו״ ממשיכה להציג את כולן", async () => {
    const t = setup();
    const { id: _id, ...base } = t.fake.row("Opportunity", "opp_1");
    t.fake.insert("Opportunity", { ...base, id: "opp_2", client_payment_status: "paid" });
    t.fake.insert("Opportunity", { ...base, id: "opp_3", operational_status: "cancelled", client_payment_status: "paid" });
    const real = t.fake.service.entities;
    const service = { entities: new Proxy({}, { get: (_, n) => ({ ...real[n], count: async (q) => (await real[n].filter(q)).length }) }) };
    const page = (over) => lecturesPage(service, { page: 1, pageSize: 10, kinds: ["held"], sort: "desc", ...over });
    const done = await page({ completed: true });
    expect(done.total).toBe(1);
    expect(done.items[0]).toMatchObject({ id: "opp_2", closed: true, free: false });
    expect((await page({})).items.map((l) => l.id).sort()).toEqual(["opp_1", "opp_2"]);
  });

  it("טווח הימים בלוח: 0 = בלי הגבלה", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-27T10:00:00Z"));
    try {
      const items = [{ id: "old", date: "2026-06-01" }, { id: "new", date: "2026-12-20" }];
      expect(recentDone(items, 30).map((o) => o.id)).toEqual(["new"]);
      expect(recentDone(items, 0).map((o) => o.id)).toEqual(["new", "old"]);
    } finally { vi.useRealTimers(); }
  });
});
