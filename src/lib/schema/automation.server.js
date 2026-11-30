// פעולות אוטומטיות אחרי שמירה מוצלחת — רק בשמירה רגילה (לא בייבוא).
// כל פעולה כותבת דרך saveRecord (save), ובודקת קודם מה כבר קיים — הרצה חוזרת לא משנה כלום.
import { isEmpty } from "@/lib/schema/fields";
import { isSending } from "@/lib/schema/process.server";

export const AFTER = {
  // לקוח פרטי: איש קשר באותו שם, שיוך עכשווי, ואיש קשר ראשי.
  async Account({ record, isCreate, changed, db, save }) {
    if (record.customer_type !== "individual" || !(isCreate || changed("customer_type"))) return;
    const [link] = await db.find("ContactAccount", { account_id: record.id, contact_account_status: "current" }, 1);
    let contactId = link?.contact_id;
    if (!contactId) {
      const contact = await save({
        entity: "Contact",
        data: { full_name: record.account_name, email: record.email, phone: record.phone, contact_status: "active" },
      });
      if (!contact.ok) return contact;
      const linked = await save({
        entity: "ContactAccount",
        data: { contact_id: contact.record.id, account_id: record.id, contact_account_status: "current" },
      });
      if (!linked.ok) return linked;
      contactId = contact.record.id;
    }
    if (record.primary_contact_id !== contactId) return save({ entity: "Account", id: record.id, data: { primary_contact_id: contactId } });
  },

  // שיבוץ: בקשות שעדיין ממתינות של שאר המרצים מבוטלות. תשובות שהתקבלו נשארות.
  async Opportunity({ record, changed, db, save }) {
    if (!changed("assigned_lecturer_id") || isEmpty(record.assigned_lecturer_id)) return;
    const pending = await db.find("AvailabilityCheck", { opportunity_id: record.id, availability_request_status: "pending" }, 500);
    for (const check of pending) {
      if (check.lecturer_id === record.assigned_lecturer_id) continue;
      await save({ entity: "AvailabilityCheck", id: check.id, data: { availability_request_status: "cancelled" } });
    }
  },

  // בקשה ראשונה שנשלחה → בתיאום. תשובת "זמין" ראשונה → התקבלה זמינות.
  async AvailabilityCheck(ctx) {
    const { record, changed, db, save } = ctx;
    const opp = await db.get("Opportunity", record.opportunity_id);
    if (!opp) return;
    if (isSending(ctx) && opp.operational_status === "awaiting_assignment")
      return save({ entity: "Opportunity", id: opp.id, data: { operational_status: "coordinating" } });
    if (changed("availability_request_status") && record.availability_request_status === "available" && opp.operational_status === "coordinating")
      return save({ entity: "Opportunity", id: opp.id, data: { operational_status: "availability_received" } });
  },
};