// שתי נפילות מבדיקת האתר (29.12): פנייה עם 4–5 ערכים שלא נשמרה, ושינוי מועד להרצאה משובצת.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminSaveInquiry } from "@/lib/inquiry-fns";
import { listRequestCards } from "@/lib/views.server";
import { formFromRecord, FIELD_KEYS } from "@/lib/inquiry";
import { MAX_VALUES } from "@/lib/contact-form-defaults";
import { actionErrorText } from "@/lib/action-error";

const formOf = (fake, patch) => ({
  ...formFromRecord(fake.row("Opportunity", "opp_1"), fake.row("Account", "acc_1"), fake.row("Contact", "con_1")),
  valueIds: ["val_1"], preferredIds: [], confirmed: FIELD_KEYS, ...patch,
});
const saveForm = (fake, patch, extra = {}) =>
  adminSaveInquiry({ data: { id: "opp_1", form: formOf(fake, patch), ...extra }, context: fake.contextFor(ADMIN) });
const valueIds = (n) => Array.from({ length: n }, (_, i) => `val_${i + 1}`);

describe("saving an inquiry with many values", () => {
  it.each([4, MAX_VALUES])("saves %i values, the same limit as the booking form", async (n) => {
    const fake = inquiryScenario({ extra: { Value: valueIds(n).map((id) => ({ id, value_name: id })) } });
    expect(await saveForm(fake, { valueIds: valueIds(n), topic: "מנהיגות" })).toEqual({ ok: true });
    expect(fake.rows("OpportunityValue").map((v) => v.value_id).sort()).toEqual(valueIds(n));
    expect(fake.row("Opportunity", "opp_1").requested_topic).toBe("מנהיגות");
  });

  it("above the limit: refused, and shown in Hebrew instead of technical JSON", async () => {
    const error = await saveForm(inquiryScenario(), { valueIds: valueIds(MAX_VALUES + 1) }).catch((e) => e);
    expect(actionErrorText(error)).toBe(`אפשר לבחור עד ${MAX_VALUES} ערכים.`);
  });

  it("other errors: technical input errors get a general Hebrew message, the rest pass through", () => {
    expect(actionErrorText(new Error('[{"code":"invalid_type","path":["form","topic"],"message":"Invalid input"}]'))).toContain("לא עברו בדיקה");
    expect(actionErrorText(new Error("כבר שובץ מרצה לפנייה"))).toBe("כבר שובץ מרצה לפנייה");
    expect(actionErrorText(null)).toBe("הפעולה נכשלה. נסו שוב.");
  });
});

describe("moving a lecture that already has a lecturer", () => {
  const assigned = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00" };
  const scenario = () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")] });
    fake.insert("Opportunity", { ...fake.row("Opportunity", "opp_1"), id: "opp_2", requested_date: "2027-03-12", confirmed_datetime: "2027-03-12T10:00:00" });
    return fake;
  };

  it("tells the lecturer and asks them to confirm the new date", async () => {
    const fake = scenario();
    expect((await saveForm(fake, { date: "2027-03-15" }, { dateChangeReason: "client_asked" })).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1").confirmed_datetime).toBe("2027-03-15T10:00:00");
    const notices = fake.rows("LecturerNotification").filter((n) => n.lecturer_id === "lec_a");
    expect(notices).toHaveLength(1);
    expect(notices[0].message).toContain("15/03/2027");
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "pending", proposed_datetime: "2027-03-15T10:00:00" });
    // בכרטיס של המרצה: ״המועד עודכן״, ולא ״ההרצאה חזרה לחיפוש מרצה״.
    const card = async () => (await listRequestCards(fake.service, "lec_a")).find((c) => c.id === "chk_a").update;
    expect(await card()).toMatchObject({ kind: "date", answer: "available", date: "2027-03-10" });
    // שינוי שני לפני שהמרצה ענה: המועד הקודם הוא זה שהמרצה באמת אישר.
    expect((await saveForm(fake, { date: "2027-03-16" }, { dateChangeReason: "client_asked" })).ok).toBe(true);
    expect(await card()).toMatchObject({ kind: "date", date: "2027-03-10" });
  });

  it("refuses a day on which the lecturer already has another lecture, and changes nothing", async () => {
    const fake = scenario();
    const res = await saveForm(fake, { date: "2027-03-12", time: "10:30" }, { dateChangeReason: "client_asked" });
    expect(res.ok).toBe(false);
    expect(Object.values(res.errors)[0]).toContain("ביום הזה");
    expect(fake.row("Opportunity", "opp_1").confirmed_datetime).toBe("2027-03-10T10:00:00");
    expect(fake.rows("LecturerNotification")).toHaveLength(0);
  });
});
