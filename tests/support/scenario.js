// מצב התחלתי משותף: לקוח ארגוני, איש קשר, שני מרצים פעילים ופנייה עם כל הפרטים מאושרים.
import { FIELD_KEYS } from "@/lib/inquiry";
import { createFakeBase44 } from "./fake-base44.js";

export function inquiryScenario({ opportunity = {}, checks = [], extra = {} } = {}) {
  return createFakeBase44({
    Account: [{ id: "acc_1", account_name: "חברת בדיקה", customer_type: "organization", account_status: "initial" }],
    Contact: [{ id: "con_1", full_name: "רונית ישראלי", email: "ronit@example.test", phone: "+972501234567", contact_status: "active" }],
    ContactAccount: [{ id: "ca_1", contact_id: "con_1", account_id: "acc_1", contact_account_status: "current" }],
    Lecturer: [
      { id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", phone: "+972521111111", email: "dana@example.test" },
      { id: "lec_b", full_name: "אבי מזרחי", lecturer_stage: "active" },
      { id: "lec_off", full_name: "לא פעיל", lecturer_stage: "inactive" },
    ],
    Opportunity: [{
      id: "opp_1",
      account_id: "acc_1",
      requester_contact_id: "con_1",
      opportunity_title: "חברת בדיקה",
      inquiry_source: "website",
      intake_required_fields: ["customerType", "contactName", "email", "phone", "orgName"],
      requested_topic: "חוסן",
      requested_date: "2027-03-10",
      requested_time: "10:00",
      lecture_format: "physical",
      requested_location: "תל אביב",
      estimated_attendees: 80,
      attendees_range: "50-99",
      audience_description: "צוות פיתוח",
      quoted_amount: 3000,
      currency: "ILS",
      confirmed_fields: FIELD_KEYS,
      sales_status: "new",
      operational_status: "not_started",
      ...opportunity,
    }],
    AvailabilityCheck: checks,
    // ערך אחד מקושר לפנייה — לפחות ערך אחד נדרש לשליחת בקשות זמינות.
    OpportunityValue: [{ id: "ov_1", opportunity_id: "opp_1", value_id: "val_1" }],
    ...extra,
  });
}

export const sentCheck = (id, lecturerId, status = "pending", over = {}) => ({
  id,
  opportunity_id: "opp_1",
  lecturer_id: lecturerId,
  availability_request_status: status,
  delivery_status: "sent",
  delivery_channel: "whatsapp",
  sent_at: "2026-11-01T08:00:00.000Z",
  // בקשה למועד הפנייה (בקשה בלי מועד = ״מועד פתוח״, ראו process.server.js).
  proposed_datetime: "2027-03-10T10:00:00",
  ...(status === "available" || status === "unavailable" ? { responded_at: "2026-11-02T08:00:00.000Z" } : {}),
  ...over,
});

// הזדמנות שאושרה ושמחכה לשיבוץ (שלב 4): מרצה א׳ זמין, מרצה ב׳ עדיין לא ענה.
export const awaitingAssignment = {
  sales_status: "approved",
  approved_at: "2026-11-01T07:00:00.000Z",
  operational_status: "availability_received",
  client_payment_status: "pending",
  call_completed_at: "2026-10-31T07:00:00.000Z",
};
