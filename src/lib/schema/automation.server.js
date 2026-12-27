// פעולות אוטומטיות אחרי שמירה מוצלחת — רק בשמירה רגילה (לא בייבוא).
// כל פעולה כותבת דרך saveRecord (save), ובודקת קודם מה כבר קיים — הרצה חוזרת לא משנה כלום.
import { isEmpty } from "@/lib/schema/fields";
import { isSending } from "@/lib/schema/process.server";
import { closureKind, sendClosureNotices } from "@/lib/schema/closure-notices.server";
import { sendAssignedNotice } from "@/lib/schema/assignment-notice.server";
import { SYNCED_FIELDS } from "@/lib/monday/lecturer-map";
import { SYNCED_FIELDS as SALES_SYNCED_FIELDS } from "@/lib/monday/sales-map";
import { formFromRecord, missingOf, excludedOf, intakeRequiredOf } from "@/lib/inquiry";

const IN_REVIEW = ["in_review", "proposal", "closing"];
// בירור וסגירת פרטים (שלב 2): השיחה התקיימה וכל פרטי ההזמנה הושלמו — אפשר לאשר את ההזמנה.
async function detailsComplete(db, opp) {
  const [account, contact] = await Promise.all([
    opp.account_id ? db.get("Account", opp.account_id) : null,
    opp.requester_contact_id ? db.get("Contact", opp.requester_contact_id) : null,
  ]);
  return missingOf(formFromRecord(opp, account, contact), opp.confirmed_fields || [], excludedOf(intakeRequiredOf(opp))).length === 0;
}

// שיבוץ: כל בקשות הזמינות של שאר המרצים מבוטלות וננעלות.
// אם ביטול נכשל — כל מה שבוטל משוחזר וגם ההזדמנות חוזרת למצבה הקודם, כדי שלא יישאר עדכון חלקי.
async function cancelOtherChecks({ record, before, patch, changed, db, save }) {
  if (isEmpty(record.assigned_lecturer_id) || !(changed("assigned_lecturer_id") || changed("operational_status"))) return;
  const checks = await db.find("AvailabilityCheck", { opportunity_id: record.id, availability_request_status: { $ne: "cancelled" } }, 500);
  const done = [];
  for (const check of checks) {
    if (check.lecturer_id === record.assigned_lecturer_id) continue;
    const res = await save({ entity: "AvailabilityCheck", id: check.id, data: { availability_request_status: "cancelled" } }).catch((e) => ({ ok: false, errors: { _form: e.message } }));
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
  async Lecturer({ record, isCreate, changed, service }) {
    const touched = isCreate || SYNCED_FIELDS.some((field) => changed(field));
    if (!touched || !service) return;
    const { pushLecturer } = await import("@/lib/monday/lecturer-sync.server");
    const res = await pushLecturer(service, record.id).catch((error) => ({ ok: false, message: error?.message }));
    if (res?.ok === false) return { ok: false, errors: { _form: `המרצה נשמר, אבל העדכון במאנדי נכשל: ${res.message}` } };
  },

  async Opportunity(ctx) {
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
    // הודעה למרצה שנבחר. כשל בהודעה לא מבטל את השיבוץ — מוחזר כאזהרה.
    const assigned = await sendAssignedNotice(ctx).catch(() => ({ ok: false }));
    if (assigned?.ok === false) return { ok: false, errors: { _form: "ההודעה למרצה שנבחר לא נשמרה" } };
    // הודעה אישית לכל מי שקיבל זימון: נבחר מרצה או שההרצאה בוטלה. כשל בהודעות לא מבטל את השמירה.
    const kind = closureKind(ctx);
    // ביטול: כל בקשות הזמינות הפתוחות נסגרות, כדי שהמרצים לא יוכלו להשיב עליהן.
    if (kind === "lecture_cancelled") {
      const open = await ctx.db.find("AvailabilityCheck", { opportunity_id: ctx.record.id, availability_request_status: { $ne: "cancelled" } }, 500);
      for (const c of open) await ctx.save({ entity: "AvailabilityCheck", id: c.id, data: { availability_request_status: "cancelled" } }).catch(() => null);
    }
    if (kind) return sendClosureNotices({ ...ctx, kind }).catch(() => ({ ok: false, errors: { _form: "ההודעות למרצים לא נשלחו" } }));
  },

  // בקשה ראשונה שנשלחה → בתיאום. תשובה ראשונה כלשהי (זמין / לא זמין), של המרצה או של מנהל בשמו → התקבלה זמינות.
  async AvailabilityCheck(ctx) {
    const { record, changed, db, save } = ctx;
    const opp = await db.get("Opportunity", record.opportunity_id);
    if (!opp) return;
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
    // שלב 2 (בירור), בקשות כבר נשלחו ומרצה ענה ״זמין״: אם השיחה התקיימה וכל הפרטים הושלמו — ההזמנה מאושרת
    // ועוברת ישר ל״ממתינה לשיבוץ״. פרטים פתוחים — נשארת בבירור, והלוח מראה שיש מרצה זמין.
    if (changed("availability_request_status") && record.availability_request_status === "available" &&
        IN_REVIEW.includes(opp.sales_status) && opp.operational_status === "not_started" && opp.call_completed_at &&
        !opp.assigned_lecturer_id && (await detailsComplete(db, opp)))
      return save({ entity: "Opportunity", id: opp.id, data: { sales_status: "approved", operational_status: "availability_received" } });
    // מעבר לפי תשובות בפועל: רק תשובת ״זמין״ תקפה מקדמת לבחירת מרצה.
    // דחייה לבדה, או היעדר מאשרים, משאירים את הפנייה בשלב בדיקת הזמינות.
    // גם בקשה שחזרה ל״ממתינה״ (מועד חדש נשלח לאישור) מחשבת מחדש — אישור למועד הקודם כבר לא נספר.
    const responded = ["available", "unavailable", "cancelled"].includes(record.availability_request_status);
    const reopened = !isSending(ctx) && record.availability_request_status === "pending" && changed("proposed_datetime");
    const preAssign = ["coordinating", "availability_received", "awaiting_assignment"];
    if (changed("availability_request_status") && (responded || reopened) && opp.sales_status === "approved" && preAssign.includes(opp.operational_status)) {
      // ״מעוניין/ת״ בבקשה עם מועד פתוח (בלי מועד שמור) אינו אישור זמינות — לא מקדם לשיבוץ.
      const available = (await db.find("AvailabilityCheck", { opportunity_id: opp.id, availability_request_status: "available" }, 50))
        .filter((c) => !isEmpty(c.proposed_datetime));
      const next = available.length ? "availability_received" : "coordinating";
      if (next !== opp.operational_status) return save({ entity: "Opportunity", id: opp.id, data: { operational_status: next } });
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
