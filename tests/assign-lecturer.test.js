// שיבוץ מרצה להזדמנות (adminAssignLecturer) — כולל כל החסימות ופעולות ההמשך.
import { describe, it, expect } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { assignGate } from "@/lib/assign-gate";

const ready = (over = {}, checks) => inquiryScenario({
  opportunity: { ...awaitingAssignment, ...over },
  checks: checks || [sentCheck("chk_a", "lec_a", "available", { offered_fee: 1500 }), sentCheck("chk_b", "lec_b", "pending")],
});
const assign = (fake, data = {}, user = ADMIN) =>
  adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true, ...data }, context: fake.contextFor(user) });

describe("assigning a lecturer", () => {
  it("assigns the lecturer who answered available and runs the follow-up actions", async () => {
    const fake = ready();
    const res = await assign(fake);
    expect(res.ok).toBe(true);

    const opp = fake.row("Opportunity", "opp_1");
    expect(opp).toMatchObject({
      assigned_lecturer_id: "lec_a",
      operational_status: "assigned",
      confirmed_datetime: "2027-03-10T10:00:00",
      // מחיר 3,000 ₪ → לפי המפתח הקבוע 75% למרצה (ולא השכר שהוצע בבקשת הזמינות).
      lecturer_fee: 2250,
      lecturer_payment_status: "pending",
      client_details_confirmed_by: ADMIN.id,
    });
    // בקשות הזמינות של שאר המרצים מבוטלות.
    expect(fake.row("AvailabilityCheck", "chk_b").availability_request_status).toBe("cancelled");
    expect(fake.row("AvailabilityCheck", "chk_a").availability_request_status).toBe("available");
    // המרצה שנבחר מקבל הודעה באפליקציה, ומי שהוזמן ולא נבחר מקבל עדכון ״הפעם זה לא הסתדר״.
    expect(fake.rows("LecturerNotification")).toEqual([
      expect.objectContaining({ lecturer_id: "lec_a", opportunity_id: "opp_1", kind: "lecture_assigned" }),
      expect.objectContaining({ lecturer_id: "lec_b", opportunity_id: "opp_1", kind: "lecturer_selected" }),
    ]);
    expect(res.channels.inApp.status).toBe("sent");
    expect(res.channels.lecturer).toMatchObject({ name: "דנה כהן", phone: "+972521111111" });
    expect(res.channels.clientEmail.to).toBe("ronit@example.test");
    expect(res.channels.clientEmail.body).toContain("המרצה: דנה כהן");
  });

  it("is idempotent: clicking the same lecturer again creates nothing new", async () => {
    const fake = ready();
    await assign(fake);
    const res = await assign(fake);
    expect(res.ok).toBe(true);
    expect(fake.rows("LecturerNotification")).toHaveLength(2);
  });

  it("only admins may assign", async () => {
    const res = await assign(ready(), {}, STAFF);
    expect(res).toEqual({ ok: false, errors: { _form: "אין לך הרשאה לשבץ מרצים" } });
  });

  it("refuses a lecturer who did not answer available", async () => {
    const fake = ready();
    const res = await assign(fake, { lecturerId: "lec_b" });
    expect(res).toMatchObject({ ok: false, errors: { assigned_lecturer_id: "אפשר לשבץ רק מרצה שענה שהוא זמין" } });
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBeUndefined();
  });

  it("requires a price agreed with the client, or an explicit no-charge", async () => {
    const fake = ready({ quoted_amount: null, currency: null });
    const res = await assign(fake);
    expect(res.ok).toBe(false);
    expect(res.errors.quoted_amount).toBeTruthy();

    const free = await assign(fake, { noCharge: true });
    expect(free.ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1").no_client_charge).toBe(true);
  });

  it("requires the admin to confirm the client approved the details", async () => {
    const res = await assign(ready(), { clientApproved: false });
    expect(res).toEqual({ ok: false, errors: { _form: "יש לאשר שהלקוח אישר את הפרטים המוצגים" } });
  });

  it("requires participants and target audience before the final assignment", async () => {
    const res = await assign(ready({ estimated_attendees: null, attendees_range: null, audience_description: null }));
    expect(res.ok).toBe(false);
    expect(res.errors._form).toContain("מספר משתתפים");
    expect(res.errors._form).toContain("קהל יעד");
  });

  it("refuses when another lecturer is already assigned", async () => {
    const fake = ready({ assigned_lecturer_id: "lec_b", operational_status: "assigned", confirmed_datetime: "2027-03-10T10:00:00" });
    const res = await assign(fake);
    expect(res).toEqual({ ok: false, errors: { _form: "כבר שובץ מרצה אחר להרצאה הזו, רעננו את המסך" } });
  });

  it("refuses a closed opportunity", async () => {
    const res = await assign(ready({ operational_status: "cancelled" }));
    expect(res).toEqual({ ok: false, errors: { _form: "ההזדמנות כבר נסגרה — אי אפשר לשבץ אליה" } });
  });

  it("refuses a lecturer already booked for another lecture on the same day", async () => {
    const fake = ready();
    fake.insert("Opportunity", {
      id: "opp_other", account_id: "acc_1", opportunity_title: "אחר", sales_status: "approved",
      operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T18:00:00",
    });
    const res = await assign(fake);
    expect(res).toMatchObject({ ok: false, errors: { assigned_lecturer_id: "המרצה כבר משובץ להרצאה אחרת באותו יום" } });
  });

  it("validates input", async () => {
    await expect(assign(ready(), { opportunityId: "" })).rejects.toThrow();
  });
});

describe("assignGate", () => {
  const opp = { quoted_amount: 1000, estimated_attendees: 40, audience_description: "הורים" };
  it("passes when everything is in place", () => {
    expect(assignGate(opp, { clientApproved: true })).toBeNull();
  });
  it("accepts a volunteer lecture without a price", () => {
    expect(assignGate({ ...opp, quoted_amount: null, is_volunteer: true }, { clientApproved: true })).toBeNull();
  });
});
