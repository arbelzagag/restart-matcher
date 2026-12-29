// כללי תהליך — רק בשמירה רגילה (לא בייבוא), ורק כשהשדה שהכלל חל עליו משתנה באותה שמירה.
import { ANSWERED, ELIGIBLE_STAGES } from "@/lib/schema/enums";
import { isEmpty, emailError, normalizePhone } from "@/lib/schema/fields";
import { phoneError } from "@/lib/phone-countries";
import { sendBlockersOf, directEntryBlockers } from "@/lib/availability-rule";
import { adminCan, BLOCKED_MESSAGES } from "@/lib/admin-policy";
import { PAYMENT_FIELDS } from "@/lib/lecturer-change-fields";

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

  // ללקוח יכולים להיות כמה אנשי קשר עכשוויים, אבל לאיש קשר יש לקוח עכשווי אחד בלבד.
  async ContactAccount({ rec, err, changed, db, id }) {
    if (rec.contact_account_status !== "current") return;
    if (!anyChanged(changed, ["contact_id", "account_id", "contact_account_status"])) return;
    const byContact = (await db.find("ContactAccount", { contact_account_status: "current", contact_id: rec.contact_id }, 2)).filter((r) => r.id !== id);
    if (byContact.length) err("contact_id", "איש הקשר כבר משויך ללקוח אחר");
  },

  async Opportunity({ rec, err, changed, db, id, actor, isCreate }) {
    // פתיחת פנייה ידנית (לא מהטופס הציבורי): פרטי הלקוח הנדרשים. חל רק ביצירה — לא על פניות קיימות.
    if (isCreate && !actor.system && rec.inquiry_source !== "website") {
      if (isEmpty(rec.requester_name)) err("requester_name", "שם איש הקשר נדרש");
      const phoneMsg = isEmpty(rec.requester_phone) ? "טלפון נדרש" : phoneError(normalizePhone(rec.requester_phone));
      if (phoneMsg) err("requester_phone", phoneMsg);
      const emailMsg = isEmpty(rec.requester_email) ? "אימייל נדרש" : emailError(rec.requester_email);
      if (emailMsg) err("requester_email", emailMsg);
      const account = isEmpty(rec.account_id) ? null : await db.get("Account", rec.account_id);
      if (!account?.customer_type) err("account_id", "יש לבחור סוג לקוח");
    }

    // מנהל בוחר מרצה רק מתוך מי שענה "זמין".
    // תיקון מרצה בהרצאה שעברה (actor.correction) — רישום של מי שבאמת העביר, בלי דרישת אישור זמינות.
    if (changed("assigned_lecturer_id") && !isEmpty(rec.assigned_lecturer_id) && !actor.system && !actor.correction) {
      const answers = id ? await db.find("AvailabilityCheck", { opportunity_id: id, lecturer_id: rec.assigned_lecturer_id, availability_request_status: "available" }, 5) : [];
      // ״מעוניין/ת״ בבקשה עם מועד פתוח אינו אישור זמינות — קודם קובעים מועד והמרצה מאשר אותו.
      const dated = answers.filter((c) => !isEmpty(c.proposed_datetime));
      // האישור חייב להיות למועד הנוכחי של הפנייה — אישור למועד קודם כבר לא תקף.
      const day0 = (rec.requested_date || rec.confirmed_datetime || "").slice(0, 10);
      const ok = dated.some((c) => !day0 || String(c.proposed_datetime).slice(0, 10) === day0);
      if (!ok && dated.length) err("assigned_lecturer_id", "המרצה אישר מועד אחר מהמועד הנוכחי של הפנייה — המועד החדש נשלח אליו לאישור");
      else if (!ok) err("assigned_lecturer_id", answers.length
        ? "המרצה סימן עניין במועד פתוח — יש לקבוע מועד ולקבל ממנו אישור זמינות לפני השיבוץ"
        : "אפשר לשבץ רק מרצה שענה שהוא זמין");
      else if (!(await eligibleLecturer(db, rec.assigned_lecturer_id))) err("assigned_lecturer_id", "המרצה אינו פעיל ולכן אי אפשר לשבץ אותו");
      // התנגשות: אותו מרצה כבר משובץ להרצאה אחרת באותו יום.
      const day = (rec.confirmed_datetime || rec.requested_date || "").slice(0, 10);
      if (day) {
        const others = await db.find("Opportunity", { assigned_lecturer_id: rec.assigned_lecturer_id, operational_status: "assigned" }, 200);
        if (others.some((o) => o.id !== id && (o.confirmed_datetime || o.requested_date || "").slice(0, 10) === day))
          err("assigned_lecturer_id", "המרצה כבר משובץ להרצאה אחרת באותו יום");
      }
    }

    // מועד שהשתנה אחרי שיבוץ: המרצה המשובץ לא יכול להיות משובץ להרצאה אחרת באותו יום.
    if (!changed("assigned_lecturer_id") && anyChanged(changed, ["requested_date", "confirmed_datetime"]) && !isEmpty(rec.assigned_lecturer_id) && rec.operational_status === "assigned") {
      const day = (rec.confirmed_datetime || rec.requested_date || "").slice(0, 10);
      const others = day ? await db.find("Opportunity", { assigned_lecturer_id: rec.assigned_lecturer_id, operational_status: "assigned" }, 200) : [];
      if (others.some((o) => o.id !== id && (o.confirmed_datetime || o.requested_date || "").slice(0, 10) === day))
        err("requested_date", "המרצה המשובץ כבר מלמד הרצאה אחרת ביום הזה. בחרו יום אחר, או החליפו מרצה קודם");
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

    if (anyChanged(changed, ["not_held_reason", "operational_status"]) && !isEmpty(rec.not_held_reason) && rec.operational_status !== "not_held")
      err("not_held_reason", "סיבה רק כשההרצאה לא התקיימה");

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
  // האדמין יכול לצפות אך לא לשנות אותם (admin-policy).
  async Lecturer({ rec, before, err, changed, id, actor }) {
    // החשבון המקושר קובע מי נכנס לכרטיס (כולל פרטי הבנק). הוא נקבע רק בשיוך הראשון לפי מייל מאומת,
    // על ידי המשתמש עצמו. מנהל לא משנה ולא מנתק אותו מהאפליקציה (admin-policy) — רק בלוח הבקרה של Base44.
    const selfLink = !actor.isAdmin && actor.lecturerId === id && rec.user_id === actor.userId && isEmpty(before.user_id);
    if (changed("user_id") && !selfLink && !(actor.isAdmin && adminCan("changeLinkedAccount")))
      err("user_id", BLOCKED_MESSAGES.changeLinkedAccount);

    // ביצירה אין id — אסור שזה ייחשב ״המרצה עצמו״.
    const own = !!id && actor.lecturerId === id;
    if (anyChanged(changed, PAYMENT_FIELDS) && !actor.system && !own && !(actor.isAdmin && adminCan("writePaymentDetails")))
      err("account_holder", BLOCKED_MESSAGES.writePaymentDetails);
  },

  // לכל מרצה עד 3 תגיות ערכים פעילות — לשמירה על אחידות.
  async LecturerTopic({ rec, err, changed, db, id, isCreate }) {
    if (!rec.is_active || !(isCreate || anyChanged(changed, ["is_active", "lecturer_id"]))) return;
    const active = await db.find("LecturerTopic", { lecturer_id: rec.lecturer_id, is_active: true }, 4);
    if (active.filter((t) => t.id !== id).length >= 5) err("value_id", "לכל מרצה אפשר לשייך עד 5 ערכים");
  },

  async AvailabilityCheck({ rec, before, err, changed, db, isCreate, actor }) {
    if (!isCreate && anyChanged(changed, ["lecturer_id", "opportunity_id"]))
      err("lecturer_id", "אי אפשר להעביר בקשה קיימת — יוצרים בקשה חדשה");

    // שליחה = בקשה חדשה שנשלחת, מעבר מטיוטה לנשלחה, או שליחה חוזרת (מועד נגדי).
    const resending = !isCreate && changed("sent_at") && !isEmpty(rec.sent_at) && rec.delivery_status !== "draft";
    if (isSending({ rec, before, changed, isCreate })) {
      if (!(await eligibleLecturer(db, rec.lecturer_id))) err("lecturer_id", "שולחים רק למרצה בסטטוס פעיל");
      // מדיניות השליחה הסמכותית — זהה לממשק ולפעולת השליחה. אין חריגים לפי תפקיד או מקור פנייה,
      // מלבד חריגה מפורשת של מנהל מתאריך, שעה ומחיר (sendOverride — מגיע רק מפעולת השליחה, לא נשמר ברשומה).
      const opp = await db.get("Opportunity", rec.opportunity_id);
      const [account, contact] = await Promise.all([
        opp?.account_id ? db.get("Account", opp.account_id) : null,
        opp?.requester_contact_id ? db.get("Contact", opp.requester_contact_id) : null,
      ]);
      const valueIds = opp ? (await db.find("OpportunityValue", { opportunity_id: opp.id }, 5)).map((v) => v.value_id) : [];
      // שיבוץ ישיר (ניר כבר דיבר עם המרצה) — כלל מקל משלו, רק מפעולת התיעוד של מנהל.
      // החלפת מרצה (actor.correction): רישום הזמינות של המרצה המחליף אחרי שכבר שובץ — בלי בדיקות לפני שיבוץ.
      const blockers = actor.correction && actor.isAdmin
        ? []
        : actor.directEntry && actor.isAdmin
        ? directEntryBlockers(opp, account, contact)
        : sendBlockersOf(opp, account, contact, { override: !!actor.sendOverride && !!actor.isAdmin, valueIds });
      if (blockers.length) err("opportunity_id", blockers[0]);
    } else if (resending) {
      if (!(await eligibleLecturer(db, rec.lecturer_id))) err("lecturer_id", "שולחים רק למרצה בסטטוס פעיל");
    }

    if (anyChanged(changed, ["delivery_channel", "lecturer_id"]) && rec.delivery_channel === "app") {
      const lecturer = await db.get("Lecturer", rec.lecturer_id);
      if (isEmpty(lecturer?.user_id)) err("delivery_channel", "למרצה אין משתמש במערכת — אי אפשר לשלוח באפליקציה");
    }

    // מי משנה תשובה: המרצה עצמו, או מנהל בשמו. פעולות מערכת (ביטול בשיבוץ) פטורות.
    const answering = changed("availability_request_status") && (!isCreate || rec.availability_request_status !== "pending");
    if (answering && !actor.system && !actor.correction) {
      if (!actor.isAdmin && actor.lecturerId !== rec.lecturer_id)
        err("availability_request_status", "רק המרצה עצמו, או מנהל בשמו, יכולים לשנות את התשובה");
      else if (before.availability_request_status === "cancelled")
        err("availability_request_status", "הבקשה בוטלה — אי אפשר לענות עליה");
      // נעילה: אחרי שיבוץ או סיום — אין שינוי תשובה באף בקשה, כולל של המרצה המשובץ וגם לא למנהל.
      const opp = await db.get("Opportunity", rec.opportunity_id);
      if (isAnswerLocked(opp, rec.lecturer_id))
        err("availability_request_status", "השיבוץ להזדמנות הזו נסגר — אי אפשר לשנות תשובה");
      // מועד שכבר עבר: המרצה לא יכול לאשר זמינות אליו (ניר יכול לתעד בדיעבד).
      const day = String(rec.proposed_datetime || "").slice(0, 10);
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
      if (!actor.isAdmin && rec.availability_request_status === "available" && day && day < today)
        err("availability_request_status", "מועד ההרצאה כבר עבר — אי אפשר לאשר אליו זמינות");
    }
  },
};