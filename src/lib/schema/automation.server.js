// פעולות אוטומטיות אחרי שמירה מוצלחת — רק בשמירה רגילה (לא בייבוא).
// כל פעולה כותבת דרך saveRecord (save), ובודקת קודם מה כבר קיים — הרצה חוזרת לא משנה כלום.
import { isEmpty } from "@/lib/schema/fields";
import { isSending } from "@/lib/schema/process.server";
import { closureKind, sendClosureNotices } from "@/lib/schema/closure-notices.server";
import { sendAssignedNotice, sendScheduleNotice, reconfirmAssignedDate } from "@/lib/schema/assignment-notice.server";
import { retireClosureNotices } from "@/lib/schema/notify.server";
import { notifyAdmins, lecturerAnswerEvent, nowIL } from "@/lib/schema/admin-notify.server";
import { SYNCED_FIELDS } from "@/lib/monday/lecturer-map";
import { SYNCED_FIELDS as SALES_SYNCED_FIELDS } from "@/lib/monday/sales-map";
import { recomputeStage, freezeChecks, unfreezeChecks, reaskOnDateChange } from "@/lib/schema/pipeline-sync.server";
import { notifyLecturer, retireNotice } from "@/lib/schema/notify.server";

const CLOSED_OP = ["completed", "cancelled", "not_held"];
const fmtDay = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

// סנכרון הפנייה מול הבקשות אחרי כל שמירה: הקפאה, פתיחה מחדש, מועד חדש, וחישוב השלב.
async function syncInquiry(ctx) {
  const { record, changed, db, save } = ctx;
  // חזרה לבירור / חזרה לפנייה חדשה / ״לחזור אליהם״ — הבקשות למרצים מוקפאות, והמרצים מקבלים הודעה.
  if (changed("sales_status") && ["new", "in_review", "future_opportunity"].includes(record.sales_status))
    await freezeChecks({ db, save, opp: record }).catch(() => null);
  // הפנייה חזרה להמתנה לתשובות — בקשות שהוקפאו נפתחות שוב.
  if ((changed("sales_status") && record.sales_status === "approved") ||
      (changed("operational_status") && record.operational_status === "coordinating" && !changed("assigned_lecturer_id")))
    await unfreezeChecks({ db, save, opp: record }).catch(() => null);
  // הרצאה שהסתיימה (התקיימה / לא התקיימה): בקשות שעוד ממתינות (למשל אישור מועד חדש) נסגרות, והמעקב יורד.
  if (changed("operational_status") && ["completed", "not_held"].includes(record.operational_status)) {
    const open = await db.find("AvailabilityCheck", { opportunity_id: record.id, availability_request_status: "pending" }, 100);
    for (const c of open) await save({ entity: "AvailabilityCheck", id: c.id, data: { availability_request_status: "cancelled" } }).catch(() => null);
  }
  // נסגרה (בוטלה / לא יצאה לפועל / לא התקיימה / התקיימה): מעקב פתוח כבר לא רלוונטי.
  const closedNow = (changed("operational_status") && CLOSED_OP.includes(record.operational_status)) ||
    (changed("sales_status") && record.sales_status === "did_not_happen");
  if (closedNow && !isEmpty(record.next_followup_at))
    await save({ entity: "Opportunity", id: record.id, data: { next_followup_at: null, next_action: null } }).catch(() => null);
  // ״לא התקיימה״ — עדכון למרצה המשובץ (״מחכה לך הרצאה״ יורדת).
  if (changed("operational_status") && record.operational_status === "not_held" && !isEmpty(record.assigned_lecturer_id)) {
    const lecturerId = record.assigned_lecturer_id;
    await retireNotice({ db, save, lecturerId, opportunityId: record.id, kind: "lecture_assigned" });
    const account = record.account_id ? await db.get("Account", record.account_id).catch(() => null) : null;
    const day = fmtDay(record.confirmed_datetime || record.requested_date);
    await notifyLecturer({ db, save, lecturerId, opportunityId: record.id, kind: "lecture_cancelled", title: "ההרצאה לא התקיימה",
      message: `רצינו לעדכן שההרצאה${account?.account_name ? ` ב${account.account_name}` : ""}${day ? ` בתאריך ${day}` : ""} לא התקיימה בסופו של דבר. תודה על הזמינות!`,
      since: Date.now() }).catch(() => null);
  }
  // המועד השתנה לפני השיבוץ — כל המרצים נשאלים אוטומטית על המועד החדש.
  if (["requested_date", "requested_time"].some((f) => changed(f)) && isEmpty(record.assigned_lecturer_id))
    await reaskOnDateChange({ db, save, opp: record }).catch(() => null);
  // השלב לפני השיבוץ תמיד לפי התשובות בפועל.
  await recomputeStage({ db, save, oppId: record.id }).catch(() => null);
}

// שיבוץ: כל בקשות הזמינות של שאר המרצים מבוטלות וננעלות.
// אם ביטול נכשל — כל מה שבוטל משוחזר וגם ההזדמנות חוזרת למצבה הקודם, כדי שלא יישאר עדכון חלקי.
async function cancelOtherChecks({ record, before, patch, changed, db, save }) {
  if (isEmpty(record.assigned_lecturer_id) || !(changed("assigned_lecturer_id") || changed("operational_status"))) return;
  const checks = await db.find("AvailabilityCheck", { opportunity_id: record.id, availability_request_status: { $ne: "cancelled" } }, 500);
  const done = [];
  for (const check of checks) {
    if (check.lecturer_id === record.assigned_lecturer_id) continue;
    // previous_answer נשמר — אם השיבוץ יבוטל, מי שאישר או עוד לא ענה יישאל שוב אוטומטית.
    const res = await save({ entity: "AvailabilityCheck", id: check.id, data: { availability_request_status: "cancelled", previous_answer: check.availability_request_status } }).catch((e) => ({ ok: false, errors: { _form: e.message } }));
    if (!res.ok) {
      for (const c of done) await db.update("AvailabilityCheck", c.id, { availability_request_status: c.availability_request_status, responded_at: c.responded_at ?? null });
      await db.update("Opportunity", record.id, Object.fromEntries(Object.keys(patch).map((f) => [f, before[f] ?? null])));
      return { ok: false, rollback: true, errors: { _form: "ביטול בקשות הזמינות של שאר המרצים נכשל — השיבוץ לא נשמר, נסו שוב" } };
    }
    done.push(check);
  }
}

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

  // מאגר המרצים מסונכרן עם הבורד במאנדי: שינוי בפרטי הזהות נכתב לפריט הבורד.
  // כשל ב-Monday לא מבטל את השמירה — מוחזר כאזהרה. הכתיבה מהסנכרון עצמו אינה מפעילה את זה (מצב ייבוא).
  async Lecturer({ record, isCreate, changed, service, db, save }) {
    // מרצה שהפך ללא פעיל: בקשות זמינות פתוחות שלו נסגרות, ושיבוץ עתידי שלו עובר ל״בסיכון״ (ניר מחליט על החלפה).
    if (!isCreate && changed("lecturer_stage") && record.lecturer_stage === "inactive") await closeInactiveLecturerWork({ record, db, save }).catch(() => null);
    // כל שינוי סטטוס של מרצה משפיע על השלב של הפניות שלו (אישור של מרצה לא פעיל לא נספר).
    if (!isCreate && changed("lecturer_stage")) {
      const mine = await db.find("AvailabilityCheck", { lecturer_id: record.id, availability_request_status: { $ne: "cancelled" } }, 500);
      for (const oppId of new Set(mine.map((c) => c.opportunity_id))) await recomputeStage({ db, save, oppId }).catch(() => null);
    }
    const touched = isCreate || SYNCED_FIELDS.some((field) => changed(field));
    if (!touched || !service) return;
    const { pushLecturer } = await import("@/lib/monday/lecturer-sync.server");
    const res = await pushLecturer(service, record.id).catch((error) => ({ ok: false, message: error?.message }));
    if (res?.ok === false) return { ok: false, errors: { _form: `המרצה נשמר, אבל העדכון במאנדי נכשל: ${res.message}` } };
  },

  async Opportunity(ctx) {
    // פנייה חדשה — בלי התראה בפעמון (היא מופיעה בלוח). אם לא טופלה 24 שעות — מגיעה התראה ״פנייה ממתינה״.
    const res = await cancelOtherChecks(ctx);
    if (res) return res;
    // הזמנה שאושרה (approved): לקוח ״בהקמה״ עובר ל״פעיל״.
    if (ctx.changed("sales_status") && ctx.record.sales_status === "approved" && ctx.record.account_id) {
      const account = await ctx.db.get("Account", ctx.record.account_id);
      if (account?.account_status === "initial") {
        const activated = await ctx.save({ entity: "Account", id: account.id, data: { account_status: "active" } });
        if (!activated.ok) return activated;
      }
    }
    // תיקון מרצה בהרצאה שעברה: רישום בלבד — בלי הודעות לאף מרצה.
    if (ctx.actor?.correction) return;
    // הודעה למרצה שנבחר. כשל בהודעה לא מבטל את השיבוץ — מוחזר כאזהרה.
    const assigned = await sendAssignedNotice(ctx).catch(() => ({ ok: false }));
    if (assigned?.ok === false) return { ok: false, errors: { _form: "ההודעה למרצה שנבחר לא נשמרה" } };
    // מועד או מקום השתנו אחרי השיבוץ — הודעה למרצה המשובץ. כשל בהודעה לא מבטל את השמירה.
    const rescheduled = await sendScheduleNotice(ctx).catch(() => ({ ok: false }));
    if (rescheduled?.ok === false) return { ok: false, errors: { _form: "הפרטים נשמרו, אבל ההודעה למרצה על השינוי לא נשמרה" } };
    await reconfirmAssignedDate(ctx).catch(() => null);
    await syncInquiry(ctx);
    // הודעה אישית לכל מי שקיבל זימון: נבחר מרצה או שההרצאה בוטלה. כשל בהודעות לא מבטל את השמירה.
    const kind = closureKind(ctx);
    // ביטול: כל בקשות הזמינות הפתוחות נסגרות, כדי שהמרצים לא יוכלו להשיב עליהן.
    // (מוקפאות — אם הפנייה תיפתח מחדש בטעות, הן נפתחות שוב). הודעת הביטול נשלחת בנפרד, לכן בלי הודעת הקפאה.
    if (kind === "lecture_cancelled") await freezeChecks({ db: ctx.db, save: ctx.save, opp: ctx.record, withNotice: false }).catch(() => null);
    if (kind) return sendClosureNotices({ ...ctx, kind }).catch(() => ({ ok: false, errors: { _form: "ההודעות למרצים לא נשלחו" } }));
  },

  // בקשה ראשונה שנשלחה → בתיאום. תשובה ראשונה כלשהי (זמין / לא זמין), של המרצה או של מנהל בשמו → התקבלה זמינות.
  async AvailabilityCheck(ctx) {
    const { record, changed, db, save } = ctx;
    const opp = await db.get("Opportunity", record.opportunity_id);
    if (!opp) return;
    // המרצה ענה בעצמו, או חזר בו מאישור — התראה בפעמון.
    const answered = lecturerAnswerEvent(ctx);
    if (answered) {
      const at = nowIL();
      // המרצה המשובץ חזר בו — ״שיבוץ בסיכון״ (דחוף), במקום ״מרצה חזר בו״.
      // כולל תשובת ״לא זמין״ לבקשת אישור מועד חדש אחרי שיבוץ.
      const atRisk = (answered.kind === "lecturer_withdrew" || record.availability_request_status === "unavailable") && opp.operational_status === "assigned" && opp.assigned_lecturer_id === record.lecturer_id;
      // ״לא זמין״ לפני שיבוץ לא דורש פעולה — בלי התראה (אם כולם סירבו, מגיעה ״הפנייה תקועה״).
      const quiet = !atRisk && answered.kind === "lecturer_answered" && answered.answer === "unavailable";
      if (!quiet) await notifyAdmins(save, { ...answered, kind: atRisk ? "assignment_at_risk" : answered.kind, opportunityId: opp.id, lecturerId: record.lecturer_id, eventAt: at, key: `${atRisk ? "risk" : "ans"}:${record.id}:${at}` });
    }
    // בקשה חדשה או בקשה שנפתחה מחדש (מועד חדש / ״לשאול אם עדיין זמינים״): הודעות הסגירה הישנות של המרצה
    // על ההרצאה הזו (״הפעם זה לא הסתדר״, ״עדכון לגבי ההרצאה״, ״ההרצאה בוטלה״) כבר לא נכונות ויורדות מהמסך.
    if (record.availability_request_status === "pending" && record.delivery_status !== "draft" &&
        (isSending(ctx) || changed("availability_request_status") || changed("sent_at"))) {
      await retireClosureNotices({ db, save, lecturerId: record.lecturer_id, opportunityId: opp.id }).catch(() => null);
    }
    // שליחת בקשת זמינות = תחילת תיאום מרצים: לקוח ״בהקמה״ עובר ל״פעיל״.
    if (isSending(ctx) && opp.account_id) {
      const account = await db.get("Account", opp.account_id);
      if (account?.account_status === "initial") {
        const res = await save({ entity: "Account", id: account.id, data: { account_status: "active" } });
        if (!res.ok) return res;
      }
    }
    if (isSending(ctx) && opp.operational_status === "awaiting_assignment")
      return save({ entity: "Opportunity", id: opp.id, data: { operational_status: "coordinating" } });
    // מעבר לפי תשובות בפועל (מקור אחד — recomputeStage): רק אישור תקף למועד הנוכחי, של מרצה פעיל, מקדם לשיבוץ.
    if (changed("availability_request_status") || changed("proposed_datetime")) {
      // המרצה אישר מועד נגדי שניר הציע לו — זה המועד החדש של הפנייה (וכל השאר נשאלים עליו אוטומטית).
      if (record.availability_request_status === "available" && record.previous_answer === "unavailable" && changed("availability_request_status") &&
          opp.sales_status === "approved" && isEmpty(opp.assigned_lecturer_id)) {
        const when = String(record.proposed_datetime || "").slice(0, 16);
        if (when && when.slice(0, 10) !== opp.requested_date)
          await save({ entity: "Opportunity", id: opp.id, data: { requested_date: when.slice(0, 10), requested_time: when.slice(11, 16) } }).catch(() => null);
      }
      return recomputeStage({ db, save, oppId: opp.id });
    }
  },
};

// הפניות מסונכרנות עם בורד «מכירת הרצאות»: אחרי פעולות ההמשך של הפנייה, שינוי בשדה מסונכרן נכתב לפריט.
// שמירה שהגיעה ממאנדי (actor.monday) לא נדחפת חזרה. בלי מפתח Monday (סביבת פיתוח) — לא רץ.
// כשל ב-Monday לא מבטל את השמירה — מוחזר כאזהרה.
async function pushOpportunityToMonday({ record, isCreate, changed, service, actor }) {
  if (!service || actor?.monday) return;
  if (!isCreate && !SALES_SYNCED_FIELDS.some((field) => changed(field))) return;
  // טעינה דינמית: קוד Monday (ו-base44:runtime) לא נטען עם שכבת השמירה, כך שתקלה בו לא מפילה שום מסך.
  const loaded = await Promise.all([import("@/lib/monday/client.server"), import("@/lib/monday/sales-sync.server")]).catch(() => null);
  if (!loaded) return;
  const [{ mondayConfigured }, { pushOpportunity }] = loaded;
  let configured = false;
  try { configured = mondayConfigured(); } catch { configured = false; }
  if (!configured) return;
  const checkGroup = isCreate || changed("sales_status") || changed("operational_status");
  const res = await pushOpportunity(service, record.id, { checkGroup }).catch((error) => ({ ok: false, message: error?.message }));
  if (res?.ok === false) return { ok: false, errors: { _form: `הפנייה נשמרה, אבל העדכון במאנדי נכשל: ${res.message}` } };
}

const opportunityFollowUps = AFTER.Opportunity;
AFTER.Opportunity = async (ctx) => {
  const res = await opportunityFollowUps(ctx);
  if (res?.rollback) return res;
  const pushed = await pushOpportunityToMonday(ctx);
  return res || pushed;
};

// השפעת ״לא פעיל״ על עבודה פתוחה. בקשות ממתינות נסגרות (המרצה לא יכול עוד להשיב עליהן);
// הרצאות מתוכננות שלו נשארות משובצות אבל נרשם שהמרצה לא זמין — ״שיבוץ בסיכון״ בלוח ובפעמון, וניר מחליט.
async function closeInactiveLecturerWork({ record, db, save }) {
  const checks = await db.find("AvailabilityCheck", { lecturer_id: record.id }, 500);
  for (const c of checks) {
    const st = c.availability_request_status;
    if (st === "cancelled" || st === "unavailable") continue;
    const opp = await db.get("Opportunity", c.opportunity_id);
    if (!opp || ["did_not_happen"].includes(opp.sales_status) || opp.operational_status === "completed") continue;
    const isAssigned = opp.assigned_lecturer_id === record.id && opp.operational_status === "assigned";
    if (isAssigned) {
      await save({ entity: "AvailabilityCheck", id: c.id, data: { availability_request_status: "unavailable", previous_answer: st, response_note: "המרצה הועבר ללא פעיל", responded_at: new Date().toISOString() } });
    } else if (st === "pending" || st === "available") {
      // גם אישור שכבר נתן לפני שיבוץ — כבר לא תקף (אי אפשר לשבץ מרצה לא פעיל), כדי שהלוח לא יציע אותו.
      await save({ entity: "AvailabilityCheck", id: c.id, data: { availability_request_status: "cancelled", previous_answer: st } });
    }
  }
}