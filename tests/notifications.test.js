// התראות חיצוניות: קישור ישיר למרצה, ואישור שיבוץ ללקוח שנשלח בפועל. ומה כל צד רואה.
import { describe, it, expect, vi } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminSendInquiryRequests } from "@/lib/inquiry-fns";
import { sendClientConfirmation, sendAssignmentInvite } from "@/lib/assignment-message-fns";
import { queueMessage } from "@/components/admin/inquiry/WhatsAppQueueDialog";
import { availabilityWaText } from "@/lib/availability-whatsapp";
import { clientConfirmationOf } from "@/lib/client-confirmation";
import { assignmentValuesOf, DEFAULT_EMAIL_BODY, DEFAULT_EMAIL_SUBJECT, fillTemplate } from "@/lib/assignment-template";

const assigned = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00", lecturer_payment_status: "pending", lecturer_fee: 1800 };
const withMail = (fake) => {
  const SendEmail = vi.fn(async () => ({ success: true }));
  fake.service.integrations = { Core: { SendEmail } };
  return SendEmail;
};

describe("קישור ישיר למרצה", () => {
  it("כל מרצה מקבל קישור ישיר לבקשה שלו", async () => {
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", call_completed_at: "2026-10-31T07:00:00.000Z" } });
    const res = await adminSendInquiryRequests({ data: { id: "opp_1", lecturerIds: ["lec_a"] }, context: fake.contextFor(ADMIN) });
    const [who] = res.sent;
    expect(who.checkId).toBe(fake.rows("AvailabilityCheck")[0].id);
    const text = queueMessage({ message: "היי {{שם_מרצה}}, לאישור: {{קישור}}", origin: "https://app.example" }, who);
    expect(text).toBe(`היי דנה כהן, לאישור: https://app.example/lecturer/requests?request=${who.checkId}`);
  });

  it("תזכורת וואטסאפ לבקשה שממתינה — עם קישור", () => {
    const text = availabilityWaText("דנה כהן", { date: "2027-03-10", time: "10:00" }, "https://app.example/lecturer/requests?request=chk_1");
    expect(text).toContain("לתשובה: https://app.example/lecturer/requests?request=chk_1");
  });

  it("מייל הזימון למרצה כולל קישור ללוח ההרצאות שלו", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")] });
    const SendEmail = withMail(fake);
    const res = await sendAssignmentInvite({ data: { opportunityId: "opp_1", subject: DEFAULT_EMAIL_SUBJECT, body: DEFAULT_EMAIL_BODY, origin: "https://app.example" }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(true);
    expect(SendEmail.mock.calls[0][0].body).toContain("https://app.example/lecturer/lectures");
  });
});

describe("אישור שיבוץ ללקוח", () => {
  it("נשלח לאיש הקשר מהרשומות ונרשם בתיעוד הקשר עם הלקוח", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")] });
    const SendEmail = withMail(fake);
    const res = await sendClientConfirmation({ data: { opportunityId: "opp_1", subject: "ההרצאה שובצה", body: "שלום רונית" }, context: fake.contextFor(ADMIN) });
    expect(res).toEqual({ ok: true, to: "ronit@example.test" });
    expect(SendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "ronit@example.test", subject: "ההרצאה שובצה" }));
    expect(fake.rows("CustomerActivity")[0]).toMatchObject({ activity_type: "email", opportunity_id: "opp_1" });
  });

  it("בלי מרצה משובץ או בלי מייל ללקוח: לא נשלח", async () => {
    const fake = inquiryScenario({ opportunity: awaitingAssignment });
    const SendEmail = withMail(fake);
    expect((await sendClientConfirmation({ data: { opportunityId: "opp_1", subject: "x", body: "y" }, context: fake.contextFor(ADMIN) })).ok).toBe(false);
    const noMail = inquiryScenario({ opportunity: { ...assigned, requester_contact_id: null }, checks: [sentCheck("chk_a", "lec_a", "available")] });
    withMail(noMail);
    const res = await sendClientConfirmation({ data: { opportunityId: "opp_1", subject: "x", body: "y" }, context: noMail.contextFor(ADMIN) });
    expect(res.errors._form).toContain("אין כתובת מייל");
    expect(SendEmail).not.toHaveBeenCalled();
  });

  it("רק מנהלים", async () => {
    const fake = inquiryScenario({ opportunity: assigned });
    await expect(sendClientConfirmation({ data: { opportunityId: "opp_1", subject: "x", body: "y" }, context: fake.contextFor({ id: "u", role: "user" }) })).rejects.toThrow();
  });
});

describe("מה כל צד רואה", () => {
  const opp = { ...assigned, quoted_amount: 4500, requested_topic: "חוסן" };
  const lecturer = { full_name: "דנה כהן" };
  const contact = { full_name: "רונית ישראלי", phone: "+972501234567", email: "ronit@example.test" };

  it("ללקוח: המחיר המלא, בלי שכר המרצה", () => {
    const { body } = clientConfirmationOf(opp, lecturer, { account_name: "חברה" }, contact);
    expect(body).toContain("מחיר: ₪4,500");
    expect(body).not.toContain("1,800");
  });

  it("למרצה: השכר שלו ופרטי איש הקשר, בלי המחיר ללקוח", () => {
    const { values } = assignmentValuesOf(opp, lecturer, { account_name: "חברה" }, contact, "https://app.example");
    const body = fillTemplate(DEFAULT_EMAIL_BODY, values);
    expect(body).toContain("שכר ההרצאה: ₪1,800");
    expect(body).toContain("רונית ישראלי · +972501234567");
    expect(body).not.toContain("4,500");
  });

  it("הרצאה בלי חיוב: ללקוח כתוב ״ללא חיוב״", () => {
    expect(clientConfirmationOf({ ...opp, quoted_amount: null, no_client_charge: true }, lecturer, null, contact).body).toContain("מחיר: ללא חיוב");
  });
});
