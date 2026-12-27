// מועד חלופי שמרצה הציע: ניר מאשר רק אחרי שווידא מול הלקוח שהמועד מתאים.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck } from "./support/scenario.js";
import { adminAnswerAltDate } from "@/lib/inquiry-fns";

const stage3 = { sales_status: "approved", approved_at: "2026-11-01T07:00:00.000Z", operational_status: "coordinating", client_payment_status: "pending", call_completed_at: "2026-10-31T07:00:00.000Z" };
const withAlt = () => inquiryScenario({
  opportunity: stage3,
  checks: [sentCheck("chk_a", "lec_a", "unavailable", { alt_datetime: "2027-03-12T14:00:00", proposed_datetime: "2027-03-10T10:00:00" })],
});
const answer = (fake, data) => adminAnswerAltDate({ data: { checkId: "chk_a", ...data }, context: fake.contextFor(ADMIN) });

describe("אישור מועד חלופי", () => {
  it("בלי אישור הלקוח: נחסם, ושום דבר לא משתנה", async () => {
    const fake = withAlt();
    const res = await answer(fake, { decision: "accept" });
    expect(res.ok).toBe(false);
    expect(res.errors._form).toContain("לוודא מול הלקוח");
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_date: "2027-03-10", requested_time: "10:00" });
    expect(fake.row("AvailabilityCheck", "chk_a").availability_request_status).toBe("unavailable");
  });

  it("אחרי שהלקוח אישר: המועד מתעדכן, המרצה זמין, ונרשמת הערה בתיעוד הלקוח", async () => {
    const fake = withAlt();
    expect((await answer(fake, { decision: "accept", clientConfirmed: true })).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_date: "2027-03-12", requested_time: "14:00" });
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "available", alt_datetime: null });
    const [note] = fake.rows("CustomerActivity");
    expect(note).toMatchObject({ opportunity_id: "opp_1", activity_type: "internal_note" });
    expect(note.summary).toContain("12/03/2027 בשעה 14:00");
    expect(note.summary).toContain("דנה כהן");
  });

  it("מועד נגדי לא דורש אישור לקוח מראש", async () => {
    const fake = withAlt();
    expect((await answer(fake, { decision: "counter", date: "2027-03-11", time: "09:00" })).ok).toBe(true);
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "pending", proposed_datetime: "2027-03-11T09:00:00" });
  });

  it("מועד פתוח (בקשה שנשלחה בלי מועד): קביעת המועד בלחיצה אחת, בלי אישור לקוח, כמו אצל חן", async () => {
    const fake = inquiryScenario({
      opportunity: { ...stage3, requested_date: null, requested_time: null },
      checks: [sentCheck("chk_a", "lec_a", "unavailable", { alt_datetime: "2027-03-12T14:00:00", proposed_datetime: null })],
    });
    const res = await answer(fake, { decision: "accept" });
    expect(res.ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_date: "2027-03-12", requested_time: "14:00" });
    expect(fake.row("AvailabilityCheck", "chk_a").availability_request_status).toBe("available");
  });
});
