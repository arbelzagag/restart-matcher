// טופס הפנייה, לקוח פרטי: לקוח קיים שאיש הקשר הראשי שלו נמחק לא חוסם את השליחה.
import { describe, it, expect } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { submitContactForm } from "@/lib/contact-form-fns";

const ctx = (fake) => ({ getBase44: () => ({ asServiceRole: fake.service }) });
const answers = {
  full_name: "רונית ישראלי", customer_type: "לקוח פרטי", email: "ronit@example.test", phone: "+972501234567",
  topic: "חוסן", values: ["val_1"], date: "2027-03-10", time: "10:00", lecturer: ["lec_active"],
  format: "פיזי", location: "תל אביב", attendees: "50–100", audience: "משפחה",
};
const seed = (extra = {}) => ({
  Lecturer: [{ id: "lec_active", full_name: "דנה כהן", lecturer_stage: "active" }],
  Value: [{ id: "val_1", value_name: "חוסן", value_type: "value" }],
  LecturerTopic: [{ id: "lt_1", lecturer_id: "lec_active", value_id: "val_1", is_active: true }],
  ...extra,
});

describe("טופס פנייה: לקוח פרטי", () => {
  it("לקוח פרטי חדש נשמר עם איש קשר", async () => {
    const fake = createFakeBase44(seed());
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
    const [opp] = fake.rows("Opportunity");
    expect(opp.requester_contact_id).toBe(fake.rows("Contact")[0].id);
    // שם הלקוח (השדה ״שם לקוח / גוף מזמין״ שחובה בכל לקוח) הוא שם הפונה, וגם שם הפנייה.
    expect(fake.rows("Account")[0]).toMatchObject({ account_name: "רונית ישראלי", customer_type: "individual" });
    expect(opp.opportunity_title).toBe("רונית ישראלי");
  });

  const oldAccount = (over = {}) => ({ id: "acc_old", account_name: "רונית ישראלי", customer_type: "individual", email: "ronit@example.test", account_status: "initial", ...over });

  it("לקוח פרטי קיים: הפנייה מקושרת ללקוח ולאיש הקשר הקיימים, בלי כפילות", async () => {
    const fake = createFakeBase44(seed({
      Account: [oldAccount({ primary_contact_id: "con_old" })],
      Contact: [{ id: "con_old", full_name: "רונית ישראלי", email: "ronit@example.test", contact_status: "active" }],
      ContactAccount: [{ id: "ca_old", contact_id: "con_old", account_id: "acc_old", contact_account_status: "current" }],
    }));
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
    const [opp] = fake.rows("Opportunity");
    expect(opp).toMatchObject({ account_id: "acc_old", requester_contact_id: "con_old" });
    expect(opp.contact_review_needed).toBeUndefined();
    expect(fake.rows("Account")).toHaveLength(1);
    expect(fake.rows("Contact")).toHaveLength(1);
  });

  it("לקוח פרטי קיים שאיש הקשר הראשי שלו נמחק: נוצר איש קשר חדש ומשויך, והפנייה נשמרת", async () => {
    const fake = createFakeBase44(seed({ Account: [oldAccount({ primary_contact_id: "con_deleted" })] }));
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
    const [opp] = fake.rows("Opportunity");
    const [contact] = fake.rows("Contact");
    expect(contact).toMatchObject({ full_name: "רונית ישראלי", email: "ronit@example.test" });
    expect(opp).toMatchObject({ account_id: "acc_old", requester_contact_id: contact.id });
    expect(fake.row("Account", "acc_old").primary_contact_id).toBe(contact.id);
    expect(fake.rows("ContactAccount")).toMatchObject([{ contact_id: contact.id, account_id: "acc_old", contact_account_status: "current" }]);
  });

  it("לקוח פרטי קיים בלי איש קשר ראשי, אבל עם איש קשר משויך: משתמשים בו", async () => {
    const fake = createFakeBase44(seed({
      Account: [oldAccount()],
      Contact: [{ id: "con_old", full_name: "רונית ישראלי", email: "ronit@example.test", contact_status: "active" }],
      ContactAccount: [{ id: "ca_old", contact_id: "con_old", account_id: "acc_old", contact_account_status: "current" }],
    }));
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
    expect(fake.rows("Opportunity")[0].requester_contact_id).toBe("con_old");
    expect(fake.row("Account", "acc_old").primary_contact_id).toBe("con_old");
    expect(fake.rows("Contact")).toHaveLength(1);
  });

  it("לקוח פרטי שהאימייל שלו שייך לאיש קשר של ארגון: נוצר לקוח פרטי חדש, והארגון לא משתנה", async () => {
    const fake = createFakeBase44(seed({
      Account: [{ id: "acc_org", account_name: "חברה", customer_type: "organization", account_status: "initial" }],
      Contact: [{ id: "con_org", full_name: "רונית ישראלי", email: "ronit@example.test", contact_status: "active" }],
      ContactAccount: [{ id: "ca_org", contact_id: "con_org", account_id: "acc_org", contact_account_status: "current" }],
    }));
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true, inquiryNumber: 1001 });
    const individual = fake.rows("Account").find((a) => a.customer_type === "individual");
    expect(fake.rows("Opportunity")[0].account_id).toBe(individual.id);
    expect(fake.rows("ContactAccount").find((l) => l.id === "ca_org")).toMatchObject({ account_id: "acc_org", contact_account_status: "current" });
  });
});