// כללי תהליך — רק בשמירה רגילה (לא בייבוא), ורק כשהשדה שהכלל חל עליו משתנה באותה שמירה.
import { ANSWERED, ELIGIBLE_STAGES } from "@/lib/schema/enums";
import { isEmpty } from "@/lib/schema/fields";
import { clientScheduleReady } from "@/lib/availability-rule";

const HELD = ["assigned", "completed", "not_held"];
const PRE_ASSIGN = ["not_started", "awaiting_assignment", "coordinating", "availability_received"];
const ANSWER_LOCK_OP = ["completed", "cancelled", "not_held"];
// נעילה: הזדמנות סגורה, או שובץ מרצה אחר. המרצה המשובץ עצמו יכול לעדכן תשובה — ניר מקבל אזהרה.
export const isAnswerLocked = (opp, lecturerId) => !!opp && (
  ANSWER_LOCK_OP.includes(opp.operational_status) || opp.sales_status === "did_not_happen" ||
  (!isEmpty(opp.assigned_lecturer_id) && opp.assigned_lecturer_id !== lecturerId)
);
const anyChanged = (changed, fields) => fields.some(changed);

async function isCurrentLink(db, contactId, accountId) {
  const rows = await db.find("ContactAccount", { contact_id: contactId, account_id: accountId, contact_account_status: "current" }, 1);
  return rows.length > 0;
}

async function eligibleLecturer(db, id) {
  const lecturer = await db.get("Lecturer", id);
  return lecturer && ELIGIBLE_STAGES.includes(lecturer.lecturer_stage);
}

// בקשה שעוברת עכשיו מטיוטה לנשלחה (או נוצרת כנשלחה).
export const isSending = ({ rec, before, changed, isCreate }) =>
  rec.delivery_status !== "draft" && (isCreate || (changed("delivery_status") && before.delivery_status === "draft"));

export const PROCESS = {
  async Account({ rec, err, changed, db, id, isCreate }) {
    // לקוח פרטי חדש: נוצר ממנו איש קשר, ולאיש קשר חובה אימייל או טלפון.
    if (isCreate && rec.customer_type === "individual" && isEmpty(rec.email) && isEmpty(rec.phone)) {
      err("email", "ללקוח פרטי יש למלא אימייל או טלפון — נוצר ממנו איש קשר");
      err("phone", "ללקוח פרטי יש למלא אימייל או טלפון — נוצר ממנו איש קשר");
    }

    if (anyChanged(changed, ["registration_number_type", "customer_type"]) &&
        rec.registration_number_type === "national_id" && rec.customer_type !== "individual")
      err("registration_number_type", "ת״ז מותרת רק ללקוח פרטי");

    if (changed("primary_contact_id") && !isEmpty(rec.primary_contact_id)) {
      if (isCreate || !(await isCurrentLink(db, rec.primary_contact_id, id)))
        err("primary_contact_id", "איש הקשר הראשי חייב להיות משויך ללקוח הזה כאיש קשר עכשווי");
    }
  },

  // מגבלה זמנית בקוד בלבד: איש קשר עכשווי אחד לכל לקוח, ולקוח עכשווי אחד לכל איש קשר.
  async ContactAccount({ rec, err, changed, db, id }) {
    if (rec.contact_account_status !== "current") return;
    if (!anyChanged(changed, ["contact_id", "account_id", "contact_account_status"])) return;
    const q = { contact_account_status: "current" };
    const byContact = (await db.find("ContactAccount", { ...q, contact_id: rec.contact_id }, 2)).filter((r) => r.id !== id);
    const byAccount = (await db.find("ContactAccount", { ...q, account_id: rec.account_id }, 2)).filter((r) => r.id !== id);
    if (byContact.length) err("contact_id", "איש הקשר כבר משויך ללקוח אחר");
    if (byAccount.length) err("account_id", "ללקוח כבר יש איש קשר משויך");
  },

  async Opportunity({ rec, err, changed, db, id, actor }) {
    // מנהל בוחר מרצה רק מתוך מי שענה "זמין".
    if (changed("assigned_lecturer_id") && !isEmpty(rec.assigned_lecturer_id) && !actor.system) {
      const ok = id && (await db.find("AvailabilityCheck", { opportunity_id: id, lecturer_id: rec.assigned_lecturer_id, availability_request_status: "available" }, 1)).length;
      if (!ok) err("assigned_lecturer_id", "אפשר לשבץ רק מרצה שענה שהוא זמין");
      else if (!(await eligibleLecturer(db, rec.assigned_lecturer_id))) err("assigned_lecturer_id", "המרצה אינו פעיל ולכן אי אפשר לשבץ אותו");
      // התנגשות: אותו מרצה כבר משובץ להרצאה אחרת באותו יום.
      const day = (rec.confirmed_datetime || rec.requested_date || "").slice(0, 10);
      if (day) {
        const others = await db.find("Opportunity", { assigned_lecturer_id: rec.assigned_lecturer_id, operational_status: "assigned" }, 200);
        if (others.some((o) => o.id !== id && (o.confirmed_datetime || o.requested_date || "").slice(0, 10) === day))
          err("assigned_lecturer_id", "המרצה כבר משובץ להרצאה אחרת באותו יום");
      }
    }

    // מרצה משובץ ⇔ הסטטוס התפעולי כבר לא בשלב שלפני השיבוץ.
    if (anyChanged(changed, ["operational_status", "assigned_lecturer_id"]) && !isEmpty(rec.assigned_lecturer_id) &&
        PRE_ASSIGN.includes(rec.operational_status))
      err("operational_status", "יש מרצה משובץ — הסטטוס התפעולי חייב להיות ״שובץ״ או מתקדם יותר");

    const approved = rec.sales_status === "approved";
    if (anyChanged(changed, ["operational_status", "sales_status"]) && rec.operational_status !== "not_started" && !approved)
      err("operational_status", "אפשר להתקדם בסטטוס התפעולי רק אחרי שהמכירה אושרה");

    if (anyChanged(changed, ["loss_reason", "sales_status", "operational_status"]) && !isEmpty(rec.loss_reason) &&
        rec.sales_status !== "did_not_happen" && rec.operational_status !== "cancelled")
      err("loss_reason", "סיבת אי־קיום רק כשההזדמנות לא יצאה לפועל");

    if (anyChanged(changed, ["is_volunteer", "quoted_amount", "lecturer_fee"]) && rec.is_volunteer === true) {
      if (!isEmpty(rec.quoted_amount)) err("quoted_amount", "הרצאה בהתנדבות — בלי סכום ללקוח");
      if (!isEmpty(rec.lecturer_fee)) err("lecturer_fee", "הרצאה בהתנדבות — בלי תשלום למרצה");
    }

    if (anyChanged(changed, ["operational_status", "assigned_lecturer_id", "confirmed_datetime"]) && HELD.includes(rec.operational_status)) {
      if (isEmpty(rec.assigned_lecturer_id)) err("assigned_lecturer_id", "בסטטוס הזה חובה מרצה משובץ");
      if (isEmpty(rec.confirmed_datetime)) err("confirmed_datetime", "בסטטוס הזה חובה מועד מאושר");
    }

    if (anyChanged(changed, ["approved_at", "sales_status"]) && isEmpty(rec.approved_at) === approved)
      err("approved_at", approved ? "חובה מועד אישור בהזדמנות שאושרה" : "מועד אישור רק בהזדמנות שאושרה");

    const completed = rec.operational_status === "completed";
    if (anyChanged(changed, ["completed_at", "operational_status"]) && isEmpty(rec.completed_at) === completed)
      err("completed_at", completed ? "חובה מועד ביצוע כשההרצאה התקיימה" : "מועד ביצוע רק כשההרצאה התקיימה");

    if (anyChanged(changed, ["assigned_lecturer_id", "allow_alternatives", "requested_lecturer_id"]) &&
        rec.allow_alternatives === false && !isEmpty(rec.requested_lecturer_id) &&
        !isEmpty(rec.assigned_lecturer_id) && rec.assigned_lecturer_id !== rec.requested_lecturer_id)
      err("assigned_lecturer_id", "הלקוח ביקש רק את המרצה המועדף, בלי חלופות");

    if (anyChanged(changed, ["requester_contact_id", "account_id"]) && !isEmpty(rec.requester_contact_id) &&
        !(await isCurrentLink(db, rec.requester_contact_id, rec.account_id)))
      err("requester_contact_id", "איש הקשר חייב להיות איש קשר עכשווי של הלקוח");

    for (const field of ["assigned_lecturer_id", "requested_lecturer_id"]) {
      if (changed(field) && !isEmpty(rec[field]) && !(await eligibleLecturer(db, rec[field])))
        err(field, "אפשר לבחור רק מרצה בסטטוס פעיל");
    }
  },

  // פרטי תשלום בכרטיס מרצה — ניתנים לעריכה רק על ידי המרצה עצמו (actor.lecturerId === id) או מערכת.
  // האדמין יכול לצפות אך לא לשנות אותם.
  async Lecturer({ err, changed, id, actor }) {
    const PAYMENT = [
      "account_holder", "bank_name", "bank_branch", "bank_branch_name",
      "bank_account_number", "invoice_type", "invoice_name", "business_id",
    ];
    if (anyChanged(changed, PAYMENT) && !actor.system && actor.lecturerId !== id)
      err("account_holder", "פרטי תשלום ניתנים לעריכה רק על ידי המרצה עצמו");
  },

  // לכל מרצה עד 3 תגיות ערכים פעילות — לשמירה על אחידות.
  async LecturerTopic({ rec, err, changed, db, id, isCreate }) {
    if (!rec.is_active || !(isCreate || anyChanged(changed, ["is_active", "lecturer_id"]))) return;
    const active = await db.find("LecturerTopic", { lecturer_id: rec.lecturer_id, is_active: true }, 4);
    if (active.filter((t) => t.id !== id).length >= 3) err("value_id", "לכל מרצה אפשר לשייך עד 3 ערכים");
  },

  async AvailabilityCheck({ rec, before, err, changed, db, isCreate, actor }) {
    if (!isCreate && anyChanged(changed, ["lecturer_id", "opportunity_id"]))
      err("lecturer_id", "אי אפשר להעביר בקשה קיימת — יוצרים בקשה חדשה");

    // שליחה = בקשה חדשה שנשלחת, מעבר מטיוטה לנשלחה, או שליחה חוזרת (מועד נגדי).
    const resending = !isCreate && changed("sent_at") && !isEmpty(rec.sent_at) && rec.delivery_status !== "draft";
    if (isSending({ rec, before, changed, isCreate }) || resending) {
      if (!(await eligibleLecturer(db, rec.lecturer_id))) err("lecturer_id", "שולחים רק למרצה בסטטוס פעיל");
      const opp = await db.get("Opportunity", rec.opportunity_id);
      // אכיפה גלובלית: פנייה חדשה (לפני שיחה ובירור של מנהל התפעול) חסומה לשליחה — לכל מסלול, כולל פעולות מערכת.
      // חריג יחיד: הלקוח בחר מרצים וציין תאריך ושעה — שליחה אוטומטית מהטופס, ובנגזרת ממנו גם מנהל שמוסיף מרצה.
      if (!opp || (opp.sales_status === "new" && !((actor.publicFormAutoSend || actor.isAdmin) && clientScheduleReady(opp))))
        err("opportunity_id", "הפנייה עדיין חדשה — יש לקדם אותה לבירור ומחיר ולאשר את הפרטים לפני שליחת בקשות זמינות");
      // מנהל (ניר) רשאי לשלוח לפי שיקול דעתו גם לפני שכל הפרטים אושרו.
      else if (opp.sales_status !== "approved" && !actor.isAdmin) err("opportunity_id", "שולחים בקשת זמינות רק להזדמנות שאושרה");
    }

    if (anyChanged(changed, ["delivery_channel", "lecturer_id"]) && rec.delivery_channel === "app") {
      const lecturer = await db.get("Lecturer", rec.lecturer_id);
      if (isEmpty(lecturer?.user_id)) err("delivery_channel", "למרצה אין משתמש במערכת — אי אפשר לשלוח באפליקציה");
    }

    // מי משנה תשובה: המרצה עצמו, או מנהל בשמו. פעולות מערכת (ביטול בשיבוץ) פטורות.
    const answering = changed("availability_request_status") && (!isCreate || rec.availability_request_status !== "pending");
    if (answering && !actor.system) {
      if (!actor.isAdmin && actor.lecturerId !== rec.lecturer_id)
        err("availability_request_status", "רק המרצה עצמו, או מנהל בשמו, יכולים לשנות את התשובה");
      else if (before.availability_request_status === "cancelled")
        err("availability_request_status", "הבקשה בוטלה — אי אפשר לענות עליה");
      // נעילה: אחרי שיבוץ או סיום — אין שינוי תשובה באף בקשה, כולל של המרצה המשובץ וגם לא למנהל.
      const opp = await db.get("Opportunity", rec.opportunity_id);
      if (isAnswerLocked(opp, rec.lecturer_id))
        err("availability_request_status", "השיבוץ להזדמנות הזו נסגר — אי אפשר לשנות תשובה");
    }
  },
};