// היומן החדש: סיווג השורות, ציר זמן נקי ו״דורש תשומת לב״.
import { describe, it, expect, vi, afterEach } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { saveRecord } from "@/lib/schema/writer.server";
import { adminListActivity, adminAttention } from "@/lib/activity-log-fns";
import { categoryOf, matchesFilter } from "@/lib/activity-category";

const admin = { userId: ADMIN.id, isAdmin: true };
const assigned = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00", lecturer_payment_status: "pending" };

describe("סיווג שורות היומן", () => {
  it("כל שורה מקבלת סוג: שלב, מרצים, מחיר, מועד ומקום, לקוח", () => {
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["quoted_amount"] }).category).toBe("price");
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["requested_date"] }).category).toBe("schedule");
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["sales_status", "quoted_amount"] }).category).toBe("stage");
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["assigned_lecturer_id", "operational_status"] }).category).toBe("lecturer");
    expect(categoryOf({ entity: "AvailabilityCheck", action: "update", fields: ["availability_request_status"] }).category).toBe("lecturer");
    expect(categoryOf({ entity: "Contact", action: "update", fields: ["phone"] })).toEqual({ category: "client", quiet: false });
  });

  it("שינויים טכניים שהמערכת עושה לבד מסומנים כרעש", () => {
    expect(categoryOf({ entity: "Opportunity", action: "update", fields: ["attendees_range"] }).quiet).toBe(true);
    expect(categoryOf({ entity: "Account", action: "update", fields: ["primary_contact_id"] }).quiet).toBe(true);
    expect(categoryOf({ entity: "Contact", action: "create", fields: [], kind: "public_form" }).quiet).toBe(true);
  });

  it("מסננים: מרצים, מחיר ומועד, היום", () => {
    const now = new Date("2026-12-19T12:00:00");
    expect(matchesFilter({ category: "schedule" }, "price")).toBe(true);
    expect(matchesFilter({ category: "stage", kind: "lecturer" }, "lecturer")).toBe(true);
    expect(matchesFilter({ category: "stage", at: "2026-12-19T08:00:00" }, "today", now)).toBe(true);
    expect(matchesFilter({ category: "stage", at: "2026-12-17T08:00:00" }, "today", now)).toBe(false);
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

  it("רק מנהלים", async () => {
    const fake = inquiryScenario();
    await expect(adminAttention({ context: fake.contextFor({ id: "u_x", role: "user" }) })).rejects.toThrow();
  });
});
