// טופס ההזמנה הציבורי: בדיקת התשובות ויצירת לקוח, איש קשר ופנייה — בלי התחברות.
import { describe, it, expect } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { getContactForm, submitContactForm } from "@/lib/contact-form-fns";
import { validateAnswers, DEFAULT_FORM } from "@/lib/contact-form-defaults";

const seed = () => ({
  Lecturer: [
    { id: "lec_active", full_name: "דנה כהן", lecturer_stage: "active" },
    { id: "lec_onboarding", full_name: "יוסי לוי", lecturer_stage: "onboarding" },
  ],
  Value: [
    { id: "val_1", value_name: "חוסן", value_type: "value" },
    { id: "val_2", value_name: "מנהיגות", value_type: "value" },
    { id: "val_unused", value_name: "לא בשימוש", value_type: "value" },
  ],
  LecturerTopic: [
    { id: "lt_1", lecturer_id: "lec_active", value_id: "val_1", is_active: true },
    { id: "lt_2", lecturer_id: "lec_active", value_id: "val_2", is_active: true },
  ],
});

const anonymous = (fake) => ({ getBase44: () => ({ asServiceRole: fake.service }) });

const orgAnswers = (over = {}) => ({
  full_name: "רונית ישראלי",
  customer_type: "ארגון / חברה",
  org_name: "חברת בדיקה בע״מ",
  email: "ronit@example.test",
  phone: "+972501234567",
  topic: "חוסן בעבודה",
  values: ["val_1", "val_2"],
  date: "2027-03-10",
  time: "10:00",
  lecturer: ["lec_active"],
  format: "פיזי",
  location: "תל אביב",
  attendees: "50–100",
  audience: "צוות פיתוח",
  ...over,
});

describe("public booking form", () => {
  it("shows only active lecturers and values that an active lecturer teaches", async () => {
    const fake = createFakeBase44(seed());
    const form = await getContactForm({ context: anonymous(fake) });
    expect(form.title).toBe(DEFAULT_FORM.title);
    expect(form.lecturers).toEqual([{ id: "lec_active", name: "דנה כהן" }]);
    expect(form.values.map((v) => v.id).sort()).toEqual(["val_1", "val_2"]);
  });

  it("creates account, contact, link, opportunity and value links for an organization", async () => {
    const fake = createFakeBase44(seed());
    const res = await submitContactForm({ data: { answers: orgAnswers() }, context: anonymous(fake) });
    expect(res).toEqual({ ok: true, inquiryNumber: 1001 });

    const [account] = fake.rows("Account");
    expect(account).toMatchObject({ account_name: "חברת בדיקה בע״מ", customer_type: "organization", account_status: "initial" });

    const [contact] = fake.rows("Contact");
    expect(contact).toMatchObject({ full_name: "רונית ישראלי", email: "ronit@example.test", phone: "+972501234567" });

    expect(fake.rows("ContactAccount")).toEqual([
      expect.objectContaining({ contact_id: contact.id, account_id: account.id, contact_account_status: "current" }),
    ]);

    const [opp] = fake.rows("Opportunity");
    expect(opp).toMatchObject({
      account_id: account.id,
      requester_contact_id: contact.id,
      opportunity_title: "חברת בדיקה בע״מ",
      requested_date: "2027-03-10",
      requested_time: "10:00",
      lecture_format: "physical",
      inquiry_source: "website",
      sales_status: "new",
      requested_lecturer_id: "lec_active",
      preferred_lecturer_ids: ["lec_active"],
    });
    // הטופס הציבורי לא מאשר פרטים בשם המנהל.
    expect(opp.confirmed_fields ?? []).toEqual([]);
    expect(fake.rows("OpportunityValue").map((v) => v.value_id).sort()).toEqual(["val_1", "val_2"]);
    // לא נשלחות בקשות זמינות מהטופס.
    expect(fake.rows("AvailabilityCheck")).toEqual([]);
  });

  it("creates an individual customer with an auto-created primary contact", async () => {
    const fake = createFakeBase44(seed());
    const answers = orgAnswers({ customer_type: "לקוח פרטי", org_name: "" });
    const res = await submitContactForm({ data: { answers }, context: anonymous(fake) });
    expect(res).toEqual({ ok: true, inquiryNumber: 1001 });
    const [account] = fake.rows("Account");
    expect(account).toMatchObject({ account_name: "רונית ישראלי", customer_type: "individual" });
    expect(account.primary_contact_id).toBeTruthy();
    const [opp] = fake.rows("Opportunity");
    expect(opp).toMatchObject({ opportunity_title: "רונית ישראלי", requester_contact_id: account.primary_contact_id });
  });

  it("reuses an existing organization and contact instead of creating duplicates", async () => {
    const fake = createFakeBase44(seed());
    await submitContactForm({ data: { answers: orgAnswers() }, context: anonymous(fake) });
    await submitContactForm({ data: { answers: orgAnswers({ topic: "פנייה שנייה" }) }, context: anonymous(fake) });
    expect(fake.rows("Account")).toHaveLength(1);
    expect(fake.rows("Contact")).toHaveLength(1);
    expect(fake.rows("Opportunity")).toHaveLength(2);
  });

  it("rejects missing required fields and writes nothing", async () => {
    const fake = createFakeBase44(seed());
    const res = await submitContactForm({
      data: { answers: orgAnswers({ email: "", phone: "", values: [] }) },
      context: anonymous(fake),
    });
    expect(res.ok).toBe(false);
    expect(Object.keys(res.errors)).toEqual(expect.arrayContaining(["email", "phone", "values"]));
    expect(fake.rows("Account")).toEqual([]);
    expect(fake.rows("Opportunity")).toEqual([]);
  });

  it("rejects a lecturer that is not active", async () => {
    const fake = createFakeBase44(seed());
    const res = await submitContactForm({ data: { answers: orgAnswers({ lecturer: ["lec_onboarding"] }) }, context: anonymous(fake) });
    expect(res).toEqual({ ok: false, errors: { lecturer: "יש לבחור מרצים מהרשימה" } });
    expect(fake.rows("Opportunity")).toEqual([]);
  });

  it("rolls back everything it created when a later step fails", async () => {
    const fake = createFakeBase44(seed());
    fake.failOn("Opportunity", "create");
    await expect(submitContactForm({ data: { answers: orgAnswers() }, context: anonymous(fake) })).rejects.toThrow();
    // הלקוח, איש הקשר והשיוך שנוצרו באותה שליחה נמחקו — לא נשארים כרטיסים חלקיים.
    expect(fake.rows("Account")).toEqual([]);
    expect(fake.rows("Contact")).toEqual([]);
    expect(fake.rows("ContactAccount")).toEqual([]);
    expect(fake.rows("Opportunity")).toEqual([]);
  });
});

describe("validateAnswers", () => {
  it("hides the location field for a virtual lecture", () => {
    const answers = orgAnswers({ format: "וירטואלי", location: "" });
    const errors = validateAnswers(DEFAULT_FORM.fields, answers, [{ id: "lec_active" }], [{ id: "val_1" }, { id: "val_2" }]);
    expect(errors).toEqual({});
  });

  it("allows 1 to 5 values but not more", () => {
    const values = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id }));
    const base = orgAnswers({ lecturer: [] });
    expect(validateAnswers(DEFAULT_FORM.fields, { ...base, values: ["a"] }, [], values)).toEqual({});
    expect(validateAnswers(DEFAULT_FORM.fields, { ...base, values: ["a", "b", "c", "d", "e"] }, [], values)).toEqual({});
    expect(validateAnswers(DEFAULT_FORM.fields, { ...base, values: ["a", "b", "c", "d", "e", "f"] }, [], values)).toEqual({ values: "אפשר לבחור עד 5 ערכים" });
  });

  it("requires an organization name only for organizations", () => {
    const values = [{ id: "val_1" }, { id: "val_2" }];
    const org = validateAnswers(DEFAULT_FORM.fields, orgAnswers({ org_name: "", lecturer: [] }), [], values);
    expect(org).toEqual({ org_name: "שדה חובה" });
    const individual = validateAnswers(DEFAULT_FORM.fields, orgAnswers({ customer_type: "לקוח פרטי", org_name: "", lecturer: [] }), [], values);
    expect(individual).toEqual({});
  });
});