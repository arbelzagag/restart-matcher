// טופס ההזמנה הציבורי: עד 5 ערכים, בלי נושא ההרצאה, מספר משתתפים ותיאור הקהל חובה, וקישור ברור למרצים.
import { describe, it, expect } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createFakeBase44 } from "./support/fake-base44.js";
import { getContactForm, submitContactForm } from "@/lib/contact-form-fns";
import { DEFAULT_FORM, MAPS_TO, MAX_VALUES, isFieldRequired, validateAnswers } from "@/lib/contact-form-defaults";
import PublicFormField from "@/components/contact-form/PublicFormField.jsx";

const ctx = (fake) => ({ getBase44: () => ({ asServiceRole: fake.service }) });
// הגדרות שנשמרו בעורך לפני השינוי: עם נושא, ״עד 3״, ומשתתפים וקהל לא חובה.
const OLD_FIELDS = [
  ...DEFAULT_FORM.fields.slice(0, 5),
  { id: "topic", label: "נושא ההרצאה המבוקש", type: "text", required: false, maps_to: "requested_topic" },
  ...DEFAULT_FORM.fields.slice(5).filter((f) => f.id !== "topic").map((f) =>
    f.id === "values" ? { ...f, label: "אילו ערכים חשוב לכם שההרצאה תעביר? (עד 3)" }
    : f.id === "attendees" || f.id === "audience" ? { ...f, required: false } : f),
];
const seed = (fields) => ({
  Lecturer: [{ id: "lec_active", full_name: "דנה כהן", lecturer_stage: "active" }],
  Value: [{ id: "val_1", value_name: "חוסן", value_type: "value" }],
  LecturerTopic: [{ id: "lt_1", lecturer_id: "lec_active", value_id: "val_1", is_active: true }],
  ...(fields ? { ContactFormConfig: [{ id: "cfg", ...DEFAULT_FORM, fields }] } : {}),
});
const answers = {
  full_name: "רונית ישראלי", customer_type: "לקוח פרטי", email: "ronit@example.test", phone: "+972501234567",
  values: ["val_1"], format: "פיזי", location: "תל אביב", attendees: "50–100", audience: "הורים",
};

describe("טופס ההזמנה: עדכון השדות", () => {
  it("אפשר לבחור עד 5 ערכים", () => {
    expect(MAX_VALUES).toBe(5);
    expect(DEFAULT_FORM.fields.find((f) => f.id === "values").label).toContain("עד 5");
  });

  it("ערכים חשובים — שדה חובה, לפחות ערך אחד", () => {
    expect(isFieldRequired(DEFAULT_FORM.fields.find((f) => f.id === "values"))).toBe(true);
    // גם אם בעורך סומן ״לא חובה״
    expect(isFieldRequired({ id: "values", type: "values", required: false })).toBe(true);
    const errors = validateAnswers(DEFAULT_FORM.fields, { ...answers, values: [] }, [], [{ id: "val_1" }]);
    expect(errors).toEqual({ values: "יש לבחור לפחות ערך אחד" });
  });

  it("נושא ההרצאה בטופס, לא חובה (כמו אצל חן ב-main)", () => {
    const topic = DEFAULT_FORM.fields.find((f) => f.id === "topic");
    expect(topic).toMatchObject({ maps_to: "requested_topic", required: false });
    expect(isFieldRequired(topic)).toBe(false);
    expect(MAPS_TO.some((m) => m.value === "requested_topic")).toBe(true);
  });

  it("מספר משתתפים ותיאור הקהל — שדות חובה", () => {
    const byId = (id) => DEFAULT_FORM.fields.find((f) => f.id === id);
    expect(isFieldRequired(byId("attendees"))).toBe(true);
    expect(isFieldRequired(byId("audience"))).toBe(true);
    const errors = validateAnswers(DEFAULT_FORM.fields, { ...answers, attendees: "", audience: " " }, [], [{ id: "val_1" }]);
    expect(errors).toEqual({ attendees: "שדה חובה", audience: "שדה חובה" });
  });

  it("גם טופס ששמור בהגדרות ישנות: הנושא נשאר, עד 5 ערכים, משתתפים וקהל חובה", async () => {
    const fake = createFakeBase44(seed(OLD_FIELDS));
    const form = await getContactForm({ context: ctx(fake) });
    expect(form.fields.some((f) => f.id === "topic")).toBe(OLD_FIELDS.some((f) => f.id === "topic"));
    expect(form.fields.find((f) => f.id === "values").label).toBe("אילו ערכים חשוב לכם שההרצאה תעביר? (עד 5)");
    const res = await submitContactForm({ data: { answers: { ...answers, audience: "" } }, context: ctx(fake) });
    expect(res).toEqual({ ok: false, errors: { audience: "שדה חובה" } });
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
  });

  it("קישור המרצים — כרטיס ברור עם כותרת והסבר, נפתח בלשונית חדשה", () => {
    const html = renderToStaticMarkup(h(PublicFormField, {
      field: DEFAULT_FORM.fields.find((f) => f.id === "lecturer"), value: [], onChange: () => {}, lecturers: [],
    }));
    expect(html).toContain("הכירו את המרצים שלנו");
    expect(html).toContain("באתר של RESTART");
    expect(html).toContain('href="https://restartglobal.org/');
    expect(html).toContain('target="_blank"');
  });
});