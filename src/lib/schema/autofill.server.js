// השלמות אוטומטיות על הרשומה שנשמרת — רק בשמירה רגילה (בייבוא אין לוגיקה אוטומטית).
// כל השלמה אידמפוטנטית: נקבעת רק כשהערך שונה ממה שכבר יש.
import { ANSWERED, attendeesRangeFor } from "@/lib/schema/enums";
import { isEmpty } from "@/lib/schema/fields";
import { answerKindOf } from "@/lib/answer-reasons";
import { PAID, isFreeRecord, openPaymentStatus } from "@/lib/client-paid";

const PRE_ASSIGN = ["awaiting_assignment", "coordinating", "availability_received"];
const CLOSED = ["cancelled", "not_held"];

export const AUTOFILL = {
  // ללקוח תמיד יש סטטוס: לקוח חדש (מהטופס או ידני) נוצר ״בהקמה״.
  Account({ rec, set }) {
    if (isEmpty(rec.account_status)) set("account_status", "initial");
  },

  async Opportunity({ rec, before, set, changed, patch, db, id }) {
    const put = (f, v) => { if (JSON.stringify(rec[f] ?? null) !== JSON.stringify(v ?? null)) set(f, v); };
    const payDefault = rec.is_volunteer === true ? "not_required" : "pending";

    const n = rec.estimated_attendees;
    if (changed("estimated_attendees") && Number.isInteger(n) && n >= 0) set("attendees_range", attendeesRangeFor(n));

    const now = new Date().toISOString();
    if (changed("sales_status") && !("approved_at" in patch)) {
      if (rec.sales_status === "approved" && isEmpty(rec.approved_at)) set("approved_at", now);
      if (rec.sales_status !== "approved" && !isEmpty(rec.approved_at)) set("approved_at", null);
    }
    // חזרה לשלב שלפני האישור: סטטוס תשלום הלקוח מתאפס, אלא אם כבר שולם.
    if (changed("sales_status") && rec.sales_status !== "approved" && !isEmpty(rec.client_payment_status) &&
        rec.client_payment_status !== "paid" && !("client_payment_status" in patch)) set("client_payment_status", null);

    // אישור הזדמנות: עוברת להמתנה לשיבוץ, ותשלום הלקוח מאותחל.
    if (changed("sales_status") && rec.sales_status === "approved") {
      if (rec.operational_status === "not_started" && !("operational_status" in patch)) set("operational_status", "awaiting_assignment");
      if (isEmpty(rec.client_payment_status)) set("client_payment_status", payDefault);
    }

    // שיבוץ / ביטול שיבוץ.
    if (id && changed("assigned_lecturer_id")) {
      if (!isEmpty(rec.assigned_lecturer_id)) {
        const [check] = await db.find("AvailabilityCheck", { opportunity_id: id, lecturer_id: rec.assigned_lecturer_id, availability_request_status: "available" }, 1);
        if (rec.is_volunteer !== true && !("lecturer_fee" in patch)) {
          put("lecturer_fee", check?.offered_fee ?? null);
          if (!isEmpty(rec.lecturer_fee) && isEmpty(rec.currency)) set("currency", "ILS");
        }
        if (isEmpty(rec.confirmed_datetime) && !("confirmed_datetime" in patch)) {
          const fallback = rec.requested_date && rec.requested_time ? `${rec.requested_date}T${rec.requested_time}:00` : null;
          const dt = check?.proposed_datetime || fallback;
          if (dt) set("confirmed_datetime", dt);
        }
        if (PRE_ASSIGN.includes(rec.operational_status) && !("operational_status" in patch)) set("operational_status", "assigned");
        if (isEmpty(rec.lecturer_payment_status)) set("lecturer_payment_status", payDefault);
      } else {
        if (!("lecturer_fee" in patch)) put("lecturer_fee", null);
        put("lecturer_payment_status", null);
        if (rec.operational_status === "assigned" && !("operational_status" in patch)) {
          // רק אישור למועד (לא ״מעוניין/ת״ במועד פתוח) מחזיר לממתינה לשיבוץ.
          const available = (await db.find("AvailabilityCheck", { opportunity_id: id, availability_request_status: "available" }, 50))
            .filter((c) => !isEmpty(c.proposed_datetime));
          set("operational_status", available.length ? "availability_received" : "coordinating");
        }
      }
    }

    if (changed("operational_status") && !("completed_at" in patch)) {
      if (rec.operational_status === "completed" && isEmpty(rec.completed_at)) set("completed_at", now);
      if (rec.operational_status !== "completed" && !isEmpty(rec.completed_at)) set("completed_at", null);
    }

    // ״סיום טיפול״ בהרצאה ללא חיוב אינו תשלום: אם נקבע לה אחר כך חיוב, היא חוזרת ל״ממתין לתשלום״.
    if (rec.client_payment_status === PAID && before?.client_payment_status === PAID && isFreeRecord(before) && !isFreeRecord(rec)) {
      set("client_payment_status", "pending");
    }
    // הרצאה שהוחזרה מ״התקיימה״ למתוכננת: הסימון נפתח מחדש, אחרת היא הייתה נעלמת מהלוח מיד כשתסומן שוב ״התקיימה״.
    if (before?.operational_status === "completed" && rec.operational_status === "assigned" && rec.client_payment_status === PAID && !("client_payment_status" in patch)) {
      set("client_payment_status", openPaymentStatus(rec));
    }
    // תאריך, סכום והערה שייכים לתשלום שהתקבל — ביטול הסימון ״שולם״ מנקה אותם.
    if (changed("client_payment_status") && rec.client_payment_status !== "paid") {
      for (const f of ["client_payment_date", "client_payment_amount", "client_payment_note"]) if (!isEmpty(rec[f])) set(f, null);
    }

    // ביטול / לא התקיימה: התשלומים לא נדרשים, אלא אם כבר שולמו.
    if (changed("operational_status") && CLOSED.includes(rec.operational_status)) {
      if (rec.sales_status === "approved" && rec.client_payment_status !== "paid") put("client_payment_status", "not_required");
      if (!isEmpty(rec.assigned_lecturer_id) && rec.lecturer_payment_status !== "paid") put("lecturer_payment_status", "not_required");
    }
  },

  AvailabilityCheck({ rec, before, set, changed, patch }) {
    const now = new Date().toISOString();
    // תשובה שניתנה (זמין / לא זמין) ומשתנה — לבוטלה בשיבוץ, או לממתינה במועד חדש: נשמרת התשובה הקודמת והמועד שאליו ניתנה,
    // כדי שהמרצה יראה ״ענית X למועד הקודם״ וניר יידע את מי אפשר לשאול שוב.
    if (changed("availability_request_status") && ANSWERED.includes(before?.availability_request_status) && !("previous_answer" in patch)) {
      set("previous_answer", before.availability_request_status);
      set("previous_proposed_datetime", before.proposed_datetime ?? null);
    }
    if (changed("delivery_status") && !("sent_at" in patch)) {
      if (rec.delivery_status !== "draft" && isEmpty(rec.sent_at)) set("sent_at", now);
      if (rec.delivery_status === "draft" && !isEmpty(rec.sent_at)) set("sent_at", null);
    }
    if (changed("availability_request_status") && !("responded_at" in patch)) {
      set("responded_at", ANSWERED.includes(rec.availability_request_status) ? now : null);
    }
    // סוג התשובה — בכל תשובה חדשה (כולל הצעת מועד אחר). ביטול או חזרה ל״ממתינה״ לא מוחקים אותו.
    const answerChanged = changed("availability_request_status") || (rec.availability_request_status === "unavailable" && changed("alt_datetime"));
    const kind = answerChanged ? answerKindOf(before, rec) : null;
    if (kind && !("answer_kind" in patch)) set("answer_kind", kind);
    // הסיבה שייכת לתשובה ״לא יכול/ה״ בלי מועד חלופי. תשובה אחרת מנקה אותה (ביטול הבקשה — לא).
    if (answerChanged && ANSWERED.includes(rec.availability_request_status) && kind !== "unavailable" && kind !== "withdrew" && !("decline_reason" in patch)) {
      if (!isEmpty(rec.decline_reason)) set("decline_reason", null);
      if (!isEmpty(rec.decline_note)) set("decline_note", null);
    }
  },
};