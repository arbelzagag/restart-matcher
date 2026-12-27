// שליחת בקשות זמינות: תאריך, שעה, מיקום ומחיר נדרשים. ניר רשאי לשלוח במפורש בלי תאריך, שעה או מחיר (מועד פתוח, כמו אצל חן); מיקום תמיד חובה.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario } from "./support/scenario.js";
import { adminSendInquiryRequests } from "@/lib/inquiry-fns";
import { FIELD_KEYS } from "@/lib/inquiry";

const ready = { sales_status: "in_review", call_completed_at: "2026-10-31T07:00:00.000Z" };
const send = (fake, override) =>
  adminSendInquiryRequests({ data: { id: "opp_1", lecturerIds: ["lec_a"], override }, context: fake.contextFor(ADMIN) });
const without = (...keys) => FIELD_KEYS.filter((k) => !keys.includes(k));

describe("כלל השליחה למרצים", () => {
  it("כל הפרטים מלאים, כולל מחיר: נשלח בלי חריגה", async () => {
    const fake = inquiryScenario({ opportunity: ready });
    expect((await send(fake)).ok).not.toBe(false);
    expect(fake.rows("AvailabilityCheck")).toHaveLength(1);
  });

  it("בלי מחיר: חסום, אלא אם ניר בחר במפורש לשלוח בלי מחיר", async () => {
    const fake = inquiryScenario({ opportunity: { ...ready, quoted_amount: null, currency: null, confirmed_fields: without("fee") } });
    const blocked = await send(fake);
    expect(blocked.ok).toBe(false);
    expect(fake.rows("AvailabilityCheck")).toHaveLength(0);
    expect((await send(fake, true)).ok).not.toBe(false);
    expect(fake.rows("AvailabilityCheck")).toHaveLength(1);
  });

  // מועד פתוח (חן): בלי תאריך או שעה אפשר לשלוח רק בחריגה מפורשת, והבקשה יוצאת בלי מועד.
  for (const [name, patch, key] of [
    ["תאריך", { requested_date: null }, "date"],
    ["שעה", { requested_time: null }, "time"],
  ]) {
    it(`בלי ${name}: חסום, אלא אם ניר בחר במפורש לשלוח בכל זאת (מועד פתוח)`, async () => {
      const fake = inquiryScenario({ opportunity: { ...ready, ...patch, confirmed_fields: without(key) } });
      expect((await send(fake)).ok).toBe(false);
      expect(fake.rows("AvailabilityCheck")).toHaveLength(0);
      expect((await send(fake, true)).ok).not.toBe(false);
      expect(fake.rows("AvailabilityCheck")).toHaveLength(1);
      expect(fake.rows("AvailabilityCheck")[0].proposed_datetime || null).toBeNull();
    });
  }

  for (const [name, patch, key] of [
    ["מיקום", { requested_location: null }, "location"],
  ]) {
    it(`בלי ${name}: חסום גם עם חריגה`, async () => {
      const fake = inquiryScenario({ opportunity: { ...ready, ...patch, confirmed_fields: without(key) } });
      expect((await send(fake, true)).ok).toBe(false);
      expect(fake.rows("AvailabilityCheck")).toHaveLength(0);
    });
  }

  it("הרצאה וירטואלית: לא צריך מיקום", async () => {
    const fake = inquiryScenario({ opportunity: { ...ready, lecture_format: "virtual", requested_location: null, confirmed_fields: without("location") } });
    expect((await send(fake)).ok).not.toBe(false);
  });
});
