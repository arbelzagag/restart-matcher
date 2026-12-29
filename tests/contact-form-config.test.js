// טופס פנייה עם הגדרות שנערכו בעורך הטופס: לקוח פרטי תמיד יכול לשלוח, בלי שם ארגון.
import { describe, it, expect } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { submitContactForm } from "@/lib/contact-form-fns";
import { activeFields, validateAnswers, DEFAULT_FORM } from "@/lib/contact-form-defaults";

const ctx = (fake) => ({ getBase44: () => ({ asServiceRole: fake.service }) });
const base = {
  full_name: "רונית ישראלי", email: "ronit@example.test", phone: "+972501234567", topic: "חוסן", values: ["val_1"],
  date: "2027-03-10", time: "10:00", format: "פיזי", location: "תל אביב", attendees: "50–100", audience: "הורים",
};
const seed = (fields) => ({
  Lecturer: [{ id: "lec_active", full_name: "דנה כהן", lecturer_stage: "active" }],
  Value: [{ id: "val_1", value_name: "חוסן", value_type: "value" }],
  LecturerTopic: [{ id: "lt_1", lecturer_id: "lec_active", value_id: "val_1", is_active: true }],
  ContactFormConfig: [{ id: "cfg", ...DEFAULT_FORM, fields }],
});
const edit = (id, patch) => DEFAULT_FORM.fields.map((f) => (f.id === id ? { ...f, ...patch } : f));

const cases = [
  ["אפשרויות שנכתבו אחרת בעורך (״פרטי״ / ״ארגון״)", edit("customer_type", { options: ["פרטי", "ארגון"] }), "פרטי"],
  ["שדה שם הארגון בלי שיוך לשדה במערכת", edit("org_name", { maps_to: "" }), "לקוח פרטי"],
  ["שאלת סוג הלקוח בלי שיוך לשדה במערכת", edit("customer_type", { maps_to: "" }), "לקוח פרטי"],
];

describe("טופס פנייה: לקוח פרטי עם הגדרות ערוכות", () => {
  for (const [name, fields, choice] of cases) {
    it(name, async () => {
      const answers = { ...base, customer_type: choice };
      expect(activeFields(fields, answers).some((f) => f.id === "org_name")).toBe(false);
      expect(validateAnswers(fields, answers, [{ id: "lec_active" }], [{ id: "val_1" }])).toEqual({});
      const fake = createFakeBase44(seed(fields));
      expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
      expect(fake.rows("Account")[0]).toMatchObject({ customer_type: "individual", account_name: "רונית ישראלי" });
    });
  }

  it("ארגון עם האפשרויות הערוכות: שם הארגון נדרש ונשמר", async () => {
    const fields = edit("customer_type", { options: ["פרטי", "ארגון"] });
    const answers = { ...base, customer_type: "ארגון" };
    expect(validateAnswers(fields, answers, [], [{ id: "val_1" }])).toMatchObject({ org_name: "שדה חובה" });
    const fake = createFakeBase44(seed(fields));
    expect(await submitContactForm({ data: { answers: { ...answers, org_name: "חברה" } }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
    expect(fake.rows("Account")[0]).toMatchObject({ customer_type: "organization", account_name: "חברה" });
  });
});