// בחירת מועד להרצאה: אי אפשר תאריך שעבר (גם לא בשינוי מועד), ושעה רק בין 08:00 ל-23:00.
import { describe, it, expect } from "vitest";
import { ADMIN, createFakeBase44 } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck } from "./support/scenario.js";
import { todayIL, pastDateError, lectureTimeError, scheduleErrorsOf, slotError, PAST_DATE_MSG, HOURS_MSG } from "@/lib/schedule-rules";
import { formatErrorsOf, formFromRecord } from "@/lib/inquiry";
import { validateAnswers } from "@/lib/contact-form-defaults";
import { adminAnswerAltDate, adminSaveInquiry } from "@/lib/inquiry-fns";
import { submitContactForm } from "@/lib/contact-form-fns";

// 21/12/2026 בשעה 23:30 בישראל = 21:30 UTC.
const NOW = new Date("2026-12-21T21:30:00Z");

describe("כללי המועד", () => {
  it("היום נקבע לפי שעון ישראל", () => {
    expect(todayIL(NOW)).toBe("2026-12-21");
    // 22:30 UTC כבר אחרי חצות בישראל.
    expect(todayIL(new Date("2026-12-21T22:30:00Z"))).toBe("2026-12-22");
  });

  it("תאריך שעבר חסום, היום והלאה מותר", () => {
    expect(pastDateError("2026-12-20", NOW)).toBe(PAST_DATE_MSG);
    expect(pastDateError("2025-01-01", NOW)).toBe(PAST_DATE_MSG);
    expect(pastDateError("2026-12-21", NOW)).toBeNull();
    expect(pastDateError("2027-01-05", NOW)).toBeNull();
    expect(pastDateError("", NOW)).toBeNull();
  });

  it("שעה רק בין 08:00 ל-23:00, כולל הקצוות", () => {
    for (const t of ["08:00", "12:30", "22:55", "23:00"]) expect(lectureTimeError(t)).toBeNull();
    for (const t of ["00:00", "07:55", "23:05", "23:30"]) expect(lectureTimeError(t)).toBe(HOURS_MSG);
    expect(lectureTimeError("")).toBeNull();
  });

  it("בודקים רק את מה שהשתנה מהמועד השמור", () => {
    const past = { date: "2026-05-01", time: "07:00" };
    expect(scheduleErrorsOf(past, past, NOW)).toEqual({});
    expect(scheduleErrorsOf({ ...past, time: "10:00" }, past, NOW)).toEqual({});
    expect(scheduleErrorsOf({ date: "2026-12-01", time: "07:00" }, past, NOW)).toEqual({ date: PAST_DATE_MSG });
    expect(scheduleErrorsOf(past, null, NOW)).toEqual({ date: PAST_DATE_MSG, time: HOURS_MSG });
    expect(slotError("2027-01-01", "06:00", NOW)).toBe(HOURS_MSG);
  });
});

describe("פנייה: יצירה ועריכה", () => {
  it("פנייה חדשה עם תאריך שעבר או שעה בלילה — נחסמת", () => {
    const e = formatErrorsOf({ date: "2020-01-01", time: "02:00" });
    expect(e).toEqual({ date: PAST_DATE_MSG, time: HOURS_MSG });
    expect(formatErrorsOf({ date: "2099-01-01", time: "20:00" })).toEqual({});
  });

  it("שינוי מועד בפנייה קיימת לתאריך שעבר — נחסם גם בשרת, ושום דבר לא נשמר", async () => {
    const fake = inquiryScenario();
    const opp = fake.row("Opportunity", "opp_1");
    const form = { ...formFromRecord(opp, fake.row("Account", "acc_1"), fake.row("Contact", "con_1")), valueIds: [], preferredIds: [], confirmed: [] };
    const save = (f) => adminSaveInquiry({ data: { id: "opp_1", form: f }, context: fake.contextFor(ADMIN) });
    const res = await save({ ...form, date: "2020-01-01" });
    expect(res.ok).toBe(false);
    expect(res.errors.date).toBe(PAST_DATE_MSG);
    const late = await save({ ...form, time: "23:30" });
    expect(late.errors.time).toBe(HOURS_MSG);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_date: "2027-03-10", requested_time: "10:00" });
  });

  it("הרצאה שכבר התקיימה — שמירת פרטים אחרים לא נחסמת", async () => {
    const fake = inquiryScenario({ opportunity: { requested_date: "2025-06-01", requested_time: "07:30" } });
    const opp = fake.row("Opportunity", "opp_1");
    const form = { ...formFromRecord(opp, fake.row("Account", "acc_1"), fake.row("Contact", "con_1")), valueIds: [], preferredIds: [], confirmed: [] };
    const res = await adminSaveInquiry({ data: { id: "opp_1", form: { ...form, notes: "סיכום" } }, context: fake.contextFor(ADMIN) });
    expect(res.ok).not.toBe(false);
  });
});

describe("טופס הפנייה הציבורי", () => {
  const fields = [{ id: "date", label: "תאריך", type: "date" }, { id: "time", label: "שעה", type: "time" }];
  it("תאריך שעבר ושעה מחוץ לטווח — שגיאה בשדה", () => {
    expect(validateAnswers(fields, { date: "2020-01-01", time: "06:00" })).toEqual({ date: PAST_DATE_MSG, time: HOURS_MSG });
    expect(validateAnswers(fields, { date: "2099-01-01", time: "19:00" })).toEqual({});
  });

  it("השרת לא שומר פנייה לתאריך שעבר", async () => {
    const fake = createFakeBase44({
      Lecturer: [{ id: "lec_active", full_name: "דנה כהן", lecturer_stage: "active" }],
      Value: [{ id: "val_1", value_name: "חוסן", value_type: "value" }],
    });
    const answers = {
      full_name: "רונית ישראלי", customer_type: "לקוח פרטי", email: "ronit@example.test", phone: "+972501234567",
      values: ["val_1"], date: "2020-03-10", time: "10:00", lecturer: ["lec_active"],
      format: "פיזי", location: "תל אביב", attendees: "50–100", audience: "משפחה",
    };
    const res = await submitContactForm({ data: { answers }, context: { getBase44: () => ({ asServiceRole: fake.service }) } });
    expect(res.ok).toBe(false);
    expect(Object.values(res.errors)).toContain(PAST_DATE_MSG);
    expect(fake.rows("Opportunity")).toHaveLength(0);
  });
});

describe("מועד חלופי ומועד נגדי", () => {
  const withAlt = (alt) => inquiryScenario({
    opportunity: { sales_status: "approved", operational_status: "coordinating" },
    checks: [sentCheck("chk_a", "lec_a", "unavailable", { alt_datetime: alt, proposed_datetime: "2027-03-10T10:00:00" })],
  });
  const answer = (fake, data) => adminAnswerAltDate({ data: { checkId: "chk_a", ...data }, context: fake.contextFor(ADMIN) });

  it("מועד נגדי לתאריך שעבר או בשעת לילה — נחסם", async () => {
    const fake = withAlt("2027-03-12T14:00:00");
    expect((await answer(fake, { decision: "counter", date: "2020-01-01", time: "10:00" })).errors._form).toBe(PAST_DATE_MSG);
    expect((await answer(fake, { decision: "counter", date: "2027-03-11", time: "06:00" })).errors._form).toBe(HOURS_MSG);
    expect(fake.row("AvailabilityCheck", "chk_a").proposed_datetime).toBe("2027-03-10T10:00:00");
  });

  it("מועד שהמרצה הציע וכבר עבר — אי אפשר לאשר אותו", async () => {
    const fake = withAlt("2020-03-12T14:00:00");
    const res = await answer(fake, { decision: "accept", clientConfirmed: true });
    expect(res.ok).toBe(false);
    expect(res.errors._form).toContain("כבר עבר");
    expect(fake.row("Opportunity", "opp_1").requested_date).toBe("2027-03-10");
  });
});
