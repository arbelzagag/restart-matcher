// השלמות אוטומטיות — רק בשמירה רגילה (בייבוא אין לוגיקה אוטומטית).
import { ANSWERED, attendeesRangeFor } from "@/lib/schema/enums";
import { isEmpty } from "@/lib/schema/fields";

export const AUTOFILL = {
  Opportunity({ rec, set, changed, patch }) {
    const n = rec.estimated_attendees;
    if (changed("estimated_attendees") && Number.isInteger(n) && n >= 0) set("attendees_range", attendeesRangeFor(n));

    const now = new Date().toISOString();
    if (changed("sales_status") && !("approved_at" in patch)) {
      if (rec.sales_status === "approved" && isEmpty(rec.approved_at)) set("approved_at", now);
      if (rec.sales_status !== "approved" && !isEmpty(rec.approved_at)) set("approved_at", null);
    }
    if (changed("operational_status") && !("completed_at" in patch)) {
      if (rec.operational_status === "completed" && isEmpty(rec.completed_at)) set("completed_at", now);
      if (rec.operational_status !== "completed" && !isEmpty(rec.completed_at)) set("completed_at", null);
    }
  },

  AvailabilityCheck({ rec, set, changed, patch }) {
    const now = new Date().toISOString();
    if (changed("delivery_status") && !("sent_at" in patch)) {
      if (rec.delivery_status !== "draft" && isEmpty(rec.sent_at)) set("sent_at", now);
      if (rec.delivery_status === "draft" && !isEmpty(rec.sent_at)) set("sent_at", null);
    }
    if (changed("availability_request_status") && !("responded_at" in patch)) {
      set("responded_at", ANSWERED.includes(rec.availability_request_status) ? now : null);
    }
  },
};