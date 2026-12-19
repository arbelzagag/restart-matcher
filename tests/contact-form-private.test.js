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
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true });
    const [opp] = fake.rows("Opportunity");
    expect(opp.requester_contact_id).toBe(fake.rows("Contact")[0].id);
    // שם הלקוח (השדה ״שם לקוח / גוף מזמין״ שחובה בכל לקוח) הוא שם הפונה, וגם שם הפנייה.
    expect(fake.rows("Account")[0]).toMatchObject({ account_name: "רונית ישראלי", customer_type: "individual" });
    expect(opp.opportunity_title).toBe("רונית ישראלי");
  });

  it("לקוח פרטי קיים שאיש הקשר הראשי שלו נמחק: הפנייה נשמרת ומסומנת לבדיקה", async () => {
    const fake = createFakeBase44(seed({
      Account: [{ id: "acc_old", account_name: "רונית ישראלי", customer_type: "individual", email: "ronit@example.test", primary_contact_id: "con_deleted", account_status: "initial" }],
    }));
    expect(await submitContactForm({ data: { answers }, context: ctx(fake) })).toEqual({ ok: true });
    const [opp] = fake.rows("Opportunity");
    expect(opp.account_id).toBe("acc_old");
    expect(opp.requester_contact_id ?? null).toBeNull();
    expect(opp.contact_review_needed).toBe(true);
  });
});
