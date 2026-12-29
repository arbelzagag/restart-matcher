// בקשות זמינות לא יוצאות אוטומטית אחרי מילוי טופס ההזמנה הציבורי.
// הן נשלחות רק כשמנהל התפעול לוחץ ״שליחה״ בתיק הפנייה, אחרי שיחה עם הלקוח.
import { describe, it, expect } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { inquiryScenario } from "./support/scenario.js";
import { submitContactForm } from "@/lib/contact-form-fns";
import { saveRecord } from "@/lib/schema/writer.server";

const anonymous = (fake) => ({ getBase44: () => ({ asServiceRole: fake.service }) });

const seed = () => ({
  Lecturer: [
    { id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", user_id: "user_a" },
    { id: "lec_b", full_name: "אבי מזרחי", lecturer_stage: "active" },
  ],
  Value: [{ id: "val_1", value_name: "חוסן", value_type: "value" }],
  LecturerTopic: [{ id: "lt_1", lecturer_id: "lec_a", value_id: "val_1", is_active: true }],
});

// בדיוק המקרה שבו הגרסה הישנה שלחה מיד: הלקוח בחר מרצים וגם תאריך ושעה.
const answers = {
  full_name: "רונית ישראלי",
  customer_type: "ארגון / חברה",
  org_name: "חברת בדיקה בע״מ",
  email: "ronit@example.test",
  phone: "+972501234567",
  values: ["val_1"],
  date: "2027-03-10",
  time: "10:00",
  lecturer: ["lec_a", "lec_b"],
  format: "פיזי",
  location: "תל אביב",
  attendees: "50–100",
  audience: "צוות פיתוח",
};

describe("no automatic availability requests from the booking form", () => {
  it("saves the chosen lecturers as a preference only, with no request sent", async () => {
    const fake = createFakeBase44(seed());
    const res = await submitContactForm({ data: { answers }, context: anonymous(fake) });
    expect(res).toEqual({ ok: true, inquiryNumber: 1001 });

    const [opp] = fake.rows("Opportunity");
    expect(opp.preferred_lecturer_ids).toEqual(["lec_a", "lec_b"]);
    expect(opp.sales_status).toBe("new");
    expect(opp.operational_status ?? "not_started").toBe("not_started");
    // אף בקשה לא נוצרה — לא באפליקציה, לא בוואטסאפ ולא כטיוטה.
    expect(fake.rows("AvailabilityCheck")).toEqual([]);
    // ולכן גם אף מרצה לא קיבל הודעה.
    expect(fake.rows("LecturerNotification")).toEqual([]);
  });

  it("blocks a system send to a brand-new inquiry, even one that says it came from the form", async () => {
    const fake = inquiryScenario();
    const res = await saveRecord({
      service: fake.service,
      entity: "AvailabilityCheck",
      mode: "app",
      // הדגל שהגרסה הישנה השתמשה בו כדי לעקוף את החסימה — היום אין לו שום השפעה.
      actor: { system: true, isAdmin: true, publicFormAutoSend: true },
      data: {
        opportunity_id: "opp_1",
        lecturer_id: "lec_a",
        availability_request_status: "pending",
        delivery_status: "sent",
        delivery_channel: "whatsapp",
        proposed_datetime: "2027-03-10T10:00:00",
      },
    });
    expect(res.ok).toBe(false);
    expect(res.errors.opportunity_id).toBeTruthy();
    expect(fake.rows("AvailabilityCheck")).toEqual([]);
  });
});