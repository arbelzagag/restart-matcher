// היומן החדש: סיווג השורות, ציר זמן נקי ו״דורש תשומת לב״.
import { describe, it, expect, vi, afterEach } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { saveRecord } from "@/lib/schema/writer.server";
import { adminListActivity, adminAttention } from "@/lib/activity-log-fns";
import { categoryOf, tagOf, matchesFilter, inPeriod, countByCategory } from "@/lib/activity-category";

const admin = { userId: ADMIN.id, isAdmin: true };
const assigned = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00", lecturer_payment_status: "pending" };

describe("סיווג שורות היומן", () => {
  it("כל שורה מקבלת קטגוריה אחת", () => {
    const cat = (row) => categoryOf({ action: "update", ...row }).category;
    expect(cat({ entity: "Opportunity", action: "create", fields: [] })).toBe("new_inquiry");
    expect(cat({ entity: "Opportunity", fields: ["quoted_amount"] })).toBe("price");
    expect(cat({ entity: "Opportunity", fields: ["lecturer_payment_status"] })).toBe("price");
    expect(cat({ entity: "Opportunity", fields: ["requested_date"] })).toBe("schedule");
    expect(cat({ entity: "Opportunity", fields: ["sales_status", "quoted_amount"] })).toBe("stage");
    expect(cat({ entity: "Opportunity", fields: ["assigned_lecturer_id", "operational_status"] })).toBe("assignment");
    expect(cat({ entity: "Opportunity", fields: ["next_followup_at", "next_action"] })).toBe("contact");
    expect(cat({ entity: "AvailabilityCheck", fields: ["availability_request_status"] })).toBe("availability");
    expect(cat({ entity: "Lecturer", fields: ["phone"] })).toBe("lecturer_profile");
    expect(cat({ entity: "CustomerActivity", action: "create", fields: [] })).toBe("contact");
    expect(categoryOf({ entity: "Contact", action: "update", fields: ["phone"] })).toEqual({ category: "client", quiet: false });
  });

  it("שינויים טכניים שהמערכת עושה לבד מסומנים כרעש", () => {
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["attendees_range"] }).quiet).toBe(true);
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["client_payment_status"] }).quiet).toBe(true);
    expect(categoryOf({ entity: "Account", action: "update", fields: ["primary_contact_id"] }).quiet).toBe(true);
    expect(categoryOf({ entity: "Contact", action: "create", fields: [], kind: "public_form" }).quiet).toBe(true);
  });

  it("תגיות: מקור הפנייה, תשובת המרצה, סוג השינוי בפרופיל", () => {
    expect(tagOf({ category: "new_inquiry", kind: "public_form" })).toBe("form");
    expect(tagOf({ category: "new_inquiry", kind: "admin" })).toBe("manual");
    expect(tagOf({ category: "new_inquiry", kind: "monday" })).toBe("monday");
    expect(tagOf({ category: "availability", summary: "דנה כהן ענה/תה: זמין" })).toBe("available");
    expect(tagOf({ category: "availability", summary: "דנה כהן ענה/תה: לא זמין" })).toBe("unavailable");
    expect(tagOf({ category: "availability", summary: "דנה כהן ענה/תה: לא זמין והציע/ה מועד חלופי" })).toBe("alt_date");
    expect(tagOf({ category: "availability", summary: "נשלחה בקשת זמינות לדנה כהן" })).toBe("sent");
    expect(tagOf({ category: "availability", summary: "בקשת הזמינות של דנה כהן בוטלה" })).toBe("cancelled");
    expect(tagOf({ category: "lecturer_profile", fields: ["bank_account_number", "phone"] })).toBe("bank");
    expect(tagOf({ category: "lecturer_profile", fields: ["phone"] })).toBe("lecturer_contact");
    expect(tagOf({ category: "lecturer_profile", fields: ["bio"] })).toBe("profile");
    expect(tagOf({ category: "price", fields: ["quoted_amount"] })).toBe(null);
  });

  it("סינון לפי קטגוריה ותגית, ותקופה", () => {
    const now = new Date("2026-12-19T12:00:00");
    expect(matchesFilter({ category: "availability", tag: "available" }, { category: "availability" })).toBe(true);
    expect(matchesFilter({ category: "availability", tag: "available" }, { category: "availability", tag: "unavailable" })).toBe(false);
    expect(matchesFilter({ category: "price" }, { category: "availability" })).toBe(false);
    expect(matchesFilter({ category: "price" }, {})).toBe(true);
    expect(inPeriod("2026-12-19T08:00:00", "today", now)).toBe(true);
    expect(inPeriod("2026-12-17T08:00:00", "today", now)).toBe(false);
    expect(inPeriod("2026-12-14T08:00:00", "week", now)).toBe(true);
    expect(inPeriod("2026-12-01T08:00:00", "week", now)).toBe(false);
    expect(inPeriod("2026-12-01T08:00:00", "month", now)).toBe(true);
  });

  it("מונים לכל קטגוריה ולכל תגית, בלי שינויים טכניים", () => {
    const { counts, tags } = countByCategory([
      { category: "new_inquiry", tag: "form" }, { category: "new_inquiry", tag: "form" }, { category: "new_inquiry", tag: "manual" },
      { category: "availability", tag: "unavailable" }, { category: "details", quiet: true },
    ]);
    expect(counts).toMatchObject({ new_inquiry: 3, availability: 1, details: 0, price: 0 });
    expect(tags).toEqual({ form: 2, manual: 1, unavailable: 1 });
  });
});

describe("רישום", () => {
  it("נרשמים השדות שהשתנו, ושינוי אחרי שיבוץ מסומן", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")] });
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    const [row] = fake.rows("ActivityLog");
    expect(row).toMatchObject({ fields: ["quoted_amount"], after_assignment: true });
    const [listed] = await adminListActivity({ data: { opportunityId: "opp_1" }, context: fake.contextFor(ADMIN) });
    expect(listed).toMatchObject({ category: "price", quiet: false });
  });
});

describe("היומן המלא לפי קטגוריות", () => {
  it("תשובת מרצה ושינוי פרופיל מגיעים עם קטגוריה ותגית", async () => {
    const fake = inquiryScenario({ opportunity: { ...awaitingAssignment, operational_status: "coordinating" }, checks: [sentCheck("chk_a", "lec_a")] });
    await saveRecord({ service: fake.service, entity: "AvailabilityCheck", id: "chk_a", data: { availability_request_status: "unavailable" }, actor: { userId: "u_dana", lecturerId: "lec_a" } });
    await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_b", data: { bank_account_number: "123456" }, actor: { userId: "u_avi", lecturerId: "lec_b" } });
    const listed = await adminListActivity({ data: {}, context: fake.contextFor(ADMIN) });
    expect(listed.find((r) => r.entity === "AvailabilityCheck")).toMatchObject({ category: "availability", tag: "unavailable" });
    expect(listed.find((r) => r.entity === "Lecturer")).toMatchObject({ category: "lecturer_profile", tag: "bank", lecturerId: "lec_b", lecturerName: expect.any(String) });
    const profile = listed.find((r) => r.entity === "Lecturer");
    // השורה נכתבת בשם המרצה, לא ״המרצה״.
    expect(profile.summary).toContain(fake.row("Lecturer", "lec_b").full_name);
  });

  it("היומן נטען גם כשהשליפה של שמות הפניות או המרצים נכשלת", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    fake.failOn("Opportunity", "filter");
    fake.failOn("Lecturer", "filter");
    const listed = await adminListActivity({ data: {}, context: fake.contextFor(ADMIN) });
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ category: "price", opportunityId: "opp_1", opportunityTitle: "" });
  });

  it("שאילתת היומן נכשלת בצורה הרגילה: נטען בצורה הפשוטה, וסינון התאריך נעשה בקוד", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    fake.failOn("ActivityLog", "filterPage", Object.assign(new Error("bad request"), { status: 400 }));
    const listed = await adminListActivity({ data: { days: 30 }, context: fake.contextFor(ADMIN) });
    expect(listed).toHaveLength(0); // השעון של מסד הבדיקה ב-2026-01, ״30 הימים האחרונים״ לפי השעון האמיתי — ריק
    expect(await adminListActivity({ data: {}, context: fake.contextFor(ADMIN) })).toHaveLength(1);
    expect(errors).toHaveBeenCalled();
  });

  it("כששתי הצורות נכשלות, השגיאה מספרת מה קרה", async () => {
    const fake = inquiryScenario();
    vi.spyOn(console, "error").mockImplementation(() => {});
    fake.failOn("ActivityLog", "filter", Object.assign(new Error("Too many requests"), { status: 429 }));
    await expect(adminListActivity({ data: {}, context: fake.contextFor(ADMIN) })).rejects.toThrow("טעינת היומן נכשלה: 429 Too many requests");
  });

  it("before: ״טעני עוד״ מחזיר רק פעולות ישנות יותר, גם בצורה הפשוטה", async () => {
    const fake = inquiryScenario();
    for (const amount of [4100, 4200, 4300]) {
      await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: amount }, actor: admin });
    }
    const ctx = fake.contextFor(ADMIN);
    const first = await adminListActivity({ data: { limit: 2 }, context: ctx });
    expect(first).toHaveLength(2);
    const more = await adminListActivity({ data: { limit: 2, before: first.at(-1).at }, context: ctx });
    expect(more).toHaveLength(1);
    expect(more[0].summary).toContain("4100");
    vi.spyOn(console, "error").mockImplementation(() => {});
    fake.failOn("ActivityLog", "filterPage");
    expect(await adminListActivity({ data: { limit: 2, before: first.at(-1).at }, context: ctx })).toHaveLength(1);
  });

  it("days: רק מה שקרה בימים האחרונים", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-03-01T00:00:00Z"));
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    expect(await adminListActivity({ data: { days: 7 }, context: fake.contextFor(ADMIN) })).toEqual([]);
    expect(await adminListActivity({ data: {}, context: fake.contextFor(ADMIN) })).toHaveLength(1);
    vi.useRealTimers();
  });
});

describe("דורש תשומת לב", () => {
  it("מרצה שחזר בו אחרי שיבוץ", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "unavailable", { response_note: "מילואים" })] });
    const [item] = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(item).toMatchObject({ kind: "withdrawn", opportunityId: "opp_1", note: "מילואים" });
    expect(item.text).toContain("דנה כהן");
  });

  it("ממתינה לשיבוץ בלי מחיר", async () => {
    const fake = inquiryScenario({ opportunity: { ...awaitingAssignment, quoted_amount: null, currency: null }, checks: [sentCheck("chk_a", "lec_a", "available")] });
    const items = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(items.map((i) => i.kind)).toEqual(["no_price"]);
  });

  it("ממתינה לשיבוץ עם מחיר: לא דורש תשומת לב", async () => {
    const fake = inquiryScenario({ opportunity: awaitingAssignment, checks: [sentCheck("chk_a", "lec_a", "available")] });
    expect(await adminAttention({ context: fake.contextFor(ADMIN) })).toEqual([]);
  });

  afterEach(() => vi.useRealTimers());

  it("מחיר או מועד ששונו אחרי שיבוץ", async () => {
    // השעון של מסד הבדיקה מתחיל ב-1/1/2026 — ״עכשיו״ צמוד אליו, כדי שהשינוי ייחשב מהימים האחרונים.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-02T00:00:00Z"));
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")] });
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { audience_description: "הנהלה" }, actor: admin });
    const items = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "changed_after_assign" });
    expect(items[0].text).toContain("המחיר");
    expect(items[0].note).toContain("4500");
  });

  it("שינוי ישן (לפני יותר משבועיים) כבר לא מוצג", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"));
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")] });
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    expect(await adminAttention({ context: fake.contextFor(ADMIN) })).toEqual([]);
  });

  it("מרצה שעדכן/ה פרטי בנק או טלפון: שורה אחת לכל מרצה, עם קישור לפרופיל", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-01-02T00:00:00Z"));
    const fake = inquiryScenario();
    const lecturer = { userId: "u_avi", lecturerId: "lec_b" };
    await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_b", data: { bank_account_number: "123456" }, actor: lecturer });
    await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_b", data: { phone: "0507778899" }, actor: lecturer });
    // שינוי של המנהל עצמו, או שינוי בביוגרפיה — לא דורשים תשומת לב.
    await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_a", data: { phone: "0529999999" }, actor: admin });
    await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_a", data: { bio: "חדש" }, actor: { userId: "u_dana", lecturerId: "lec_a" } });
    const items = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "lecturer_details", lecturerId: "lec_b", urgency: "today" });
    expect(items[0].text).toContain("פרטי קשר ופרטי בנק");
    expect(items[0].note).not.toContain("123456");
    expect(items[0].note).toContain("מספר חשבון עודכן");
  });

  it("דחיפות: מרצה שחזר בו קודם, משוב בסוף", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "unavailable")] });
    const [item] = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(item).toMatchObject({ kind: "withdrawn", urgency: "urgent" });
  });

  it("רק מנהלים", async () => {
    const fake = inquiryScenario();
    await expect(adminAttention({ context: fake.contextFor({ id: "u_x", role: "user" }) })).rejects.toThrow();
  });
});

describe("מעקב שוטף מול הלקוח", () => {
  afterEach(() => vi.useRealTimers());
  const at = (now) => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date(now)); };

  it("מעקב שהגיע זמנו מופיע ב״דורש תשומת לב״ ובכרטיס בלוח", async () => {
    at("2026-12-20T09:00:00+02:00");
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", call_completed_at: "2026-12-01T08:00:00.000Z", next_followup_at: "2026-12-20T08:30:00", next_action: "לבדוק אם אישרו תקציב" } });
    const [item] = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(item).toMatchObject({ kind: "followup_due", due: "today", opportunityId: "opp_1" });
    expect(item.text).toBe("מעקב מול הלקוח להיום: לבדוק אם אישרו תקציב");
    const { cardAlert } = await import("@/lib/board-cards");
    const { listOpportunityViews } = await import("@/lib/views.server");
    const [view] = await listOpportunityViews(fake.service);
    expect(cardAlert(view)).toEqual({ text: "מעקב להיום: לבדוק אם אישרו תקציב", tone: "action" });
  });

  it("מעקב מאתמול: באיחור. מעקב עתידי: לא מוצג", async () => {
    const { followupDue } = await import("@/lib/customer-activity");
    const now = new Date("2026-12-20T09:00:00+02:00");
    expect(followupDue("2026-12-19T17:00:00", now)).toBe("overdue");
    expect(followupDue("2026-12-21T09:00:00", now)).toBe(null);
    // 23:30 שעון ישראל הוא כבר ״מחר״ ב-UTC — היום נקבע לפי שעון ישראל.
    expect(followupDue("2026-12-20T10:00:00", new Date("2026-12-19T22:30:00Z"))).toBe("today");
  });

  it("מעקב שעבר לפני יותר משבוע: לא דחוף, אלא ״כשיש זמן״", async () => {
    at("2026-12-20T09:00:00+02:00");
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", call_completed_at: "2026-12-01T08:00:00.000Z", next_followup_at: "2026-12-05T08:30:00", next_action: "לחזור" } });
    const [item] = await adminAttention({ context: fake.contextFor(ADMIN) });
    expect(item).toMatchObject({ kind: "followup_due", due: "overdue", stale: true, urgency: "later" });
  });

  it("פנייה שבוטלה לא דורשת מעקב", async () => {
    at("2026-12-20T09:00:00+02:00");
    const fake = inquiryScenario({ opportunity: { sales_status: "did_not_happen", loss_reason: "other", next_followup_at: "2026-12-19T08:30:00", next_action: "לחזור" } });
    expect((await adminAttention({ context: fake.contextFor(ADMIN) })).filter((i) => i.kind === "followup_due")).toEqual([]);
  });
});
