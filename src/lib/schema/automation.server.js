// פעולות אוטומטיות אחרי שמירה מוצלחת — רק בשמירה רגילה (לא בייבוא).
// כל פעולה כותבת דרך saveRecord (save), ובודקת קודם מה כבר קיים — הרצה חוזרת לא משנה כלום.
import { isEmpty } from "@/lib/schema/fields";
import { isSending } from "@/lib/schema/process.server";
import { closureKind, sendClosureNotices } from "@/lib/schema/closure-notices.server";
import { sendAssignedNotice, sendScheduleNotice, reconfirmAssignedDate } from "@/lib/schema/assignment-notice.server";
import { retireClosureNotices } from "@/lib/schema/notify.server";
import { notifyAdmins, lecturerAnswerEvent, nowIL } from "@/lib/schema/admin-notify.server";
import { SYNCED_FIELDS } from "@/lib/monday/lecturer-map";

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
  async Lecturer({ record, isCreate, changed, service, db, save }) {
    // מרצה שהפך ללא פעיל: בקשות זמינות פתוחות שלו נסגרות, ושיבוץ עתידי שלו עובר ל״בסיכון״ (ניר מחליט על החלפה).
    if (!isCreate && changed("lecturer_stage") && record.lecturer_stage === "inactive") await closeInactiveLecturerWork({ record, db, save }).catch(() => null);
    const touched = isCreate || SYNCED_FIELDS.some((field) => changed(field));
    if (!touched || !service) return;
    const { pushLecturer } = await import("@/lib/monday/lecturer-sync.server");
    const res = await pushLecturer(service, record.id).catch((error) => ({ ok: false, message: error?.message }));
    if (res?.ok === false) return { ok: false, errors: { _form: `המרצה נשמר, אבל העדכון במאנדי נכשל: ${res.message}` } };
  },

  async Opportunity(ctx) {
    // פנייה חדשה מהטופס באתר — התראה בפעמון.
    if (ctx.isCreate && ctx.record.inquiry_source === "website") {
      await notifyAdmins(ctx.save, { kind: "new_inquiry", opportunityId: ctx.record.id, key: `new:${ctx.record.id}` });
    }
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
    // המרצה ענה בעצמו, או חזר בו מאישור — התראה בפעמון.
    const answered = lecturerAnswerEvent(ctx);
    if (answered) {
      const at = nowIL();
      // המרצה המשובץ חזר בו — ״שיבוץ בסיכון״ (דחוף), במקום ״מרצה חזר בו״.
      const atRisk = answered.kind === "lecturer_withdrew" && opp.operational_status === "assigned" && opp.assigned_lecturer_id === record.lecturer_id;
      await notifyAdmins(save, { ...answered, kind: atRisk ? "assignment_at_risk" : answered.kind, opportunityId: opp.id, lecturerId: record.lecturer_id, eventAt: at, key: `${atRisk ? "risk" : "ans"}:${record.id}:${at}` });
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
    } else if (st === "pending") {
      await save({ entity: "AvailabilityCheck", id: c.id, data: { availability_request_status: "cancelled" } });
    }
  }
}
