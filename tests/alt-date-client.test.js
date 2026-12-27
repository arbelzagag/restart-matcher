// מועד חלופי שמרצה הציע: אישור בלחיצה אחת כמו ב-main; תאריך שעבר ושעות 08:00–23:00 נאכפים.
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
  it("אישור מועד חלופי: המועד מתעדכן והמרצה זמין, בלחיצה אחת (כמו ב-main)", async () => {
    const fake = withAlt();
    expect((await answer(fake, { decision: "accept" })).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_date: "2027-03-12", requested_time: "14:00" });
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "available", alt_datetime: null });
    expect(fake.rows("CustomerActivity")).toEqual([]);
  });

  it("מועד חלופי שכבר עבר: נחסם", async () => {
    const fake = inquiryScenario({
      opportunity: stage3,
      checks: [sentCheck("chk_a", "lec_a", "unavailable", { alt_datetime: "2020-03-12T14:00:00", proposed_datetime: "2027-03-10T10:00:00" })],
    });
    const res = await answer(fake, { decision: "accept" });
    expect(res.ok).toBe(false);
    expect(fake.row("AvailabilityCheck", "chk_a").availability_request_status).toBe("unavailable");
  });

  it("מועד נגדי מחוץ לשעות 08:00–23:00: נחסם", async () => {
    const res = await answer(withAlt(), { decision: "counter", date: "2027-03-11", time: "06:00" });
    expect(res.ok).toBe(false);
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
