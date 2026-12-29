// החלפת מרצה כשניר כבר סגר עם מרצה אחר: ההרצאה עוברת אליו באותו שלב, בלי לחזור להתאמה ושיבוץ.
// מתאים להרצאה מתוכננת וגם להרצאה שהתקיימה (תיקון רישום — מי באמת העביר).
// הודעות למרצים — רק אם ניר סימן. ההודעה ״מחכה לך הרצאה חדשה״ של המרצה הקודם יורדת תמיד.
// התנגשות ביום אחר אצל המרצה החדש — אזהרה בלבד (ניר כבר תיאם איתו). תיעוד בהיסטוריית הטיפול תמיד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { nowIL } from "@/lib/il-time";
import { makeDb } from "@/lib/schema/db.server";
import { findNotice, noticeTime, notifyLecturer, retireNotice } from "@/lib/schema/notify.server";
import { sendAssignedNotice } from "@/lib/schema/assignment-notice.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const SWAPPABLE = ["assigned", "completed"];
const dayOf = (o) => String(o.confirmed_datetime || o.requested_date || "").slice(0, 10);
const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

async function load(E, id) {
  const opp = await E.Opportunity.get(id).catch(() => null);
  if (!opp) return { error: "הפנייה לא נמצאה" };
  if (!SWAPPABLE.includes(opp.operational_status) || !opp.assigned_lecturer_id) return { error: "אין בפנייה מרצה משובץ להחליף, רעננו את המסך" };
  return { opp };
}

// מה ניר צריך לדעת לפני ההחלפה: שכר שסוכם, תשלום שכבר סומן, הרצאה אחרת של המרצה החדש באותו יום.
export const adminSwapInfo = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), lecturerId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") return fail("אין לך הרשאה");
    const E = context.getBase44().asServiceRole.entities;
    const { opp, error } = await load(E, data.id);
    if (error) return fail(error);
    const day = dayOf(opp);
    const others = day
      ? rowsOf(await E.Opportunity.filter({ assigned_lecturer_id: data.lecturerId, operational_status: { $in: SWAPPABLE } }, { limit: 200 }))
      : [];
    return {
      ok: true,
      fee: opp.is_volunteer ? null : opp.lecturer_fee ?? null,
      paid: opp.lecturer_payment_status === "paid",
      clash: others.some((o) => o.id !== opp.id && dayOf(o) === day) ? fmt(day) : "",
    };
  });

export const adminSwapLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    notify: z.boolean(),
    keepFee: z.boolean(),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") return fail("אין לך הרשאה להחליף מרצה");
    const service = context.getBase44().asServiceRole;
    const E = service.entities;
    const { opp, error } = await load(E, data.id);
    if (error) return fail(error);
    if (opp.assigned_lecturer_id === data.lecturerId) return fail("זה כבר המרצה המשובץ");
    const oldId = opp.assigned_lecturer_id;
    const [before, after, account] = await Promise.all([
      E.Lecturer.get(oldId).catch(() => null),
      E.Lecturer.get(data.lecturerId).catch(() => null),
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
    ]);
    if (!after) return fail("המרצה לא נמצא");
    if (after.lecturer_stage === "inactive") return fail("המרצה לא פעיל, אי אפשר להעביר אליו הרצאה");

    // החלפה ישירה: בלי דרישת אישור זמינות (ניר סגר עם המרצה) ובלי ההודעות האוטומטיות של שיבוץ רגיל.
    const actor = { userId: context.user.id, isAdmin: true, correction: true };
    const res = await saveRecord({
      service, entity: "Opportunity", id: opp.id, actor,
      data: { assigned_lecturer_id: data.lecturerId, lecturer_fee: data.keepFee && !opp.is_volunteer ? opp.lecturer_fee ?? null : null },
    }).catch((e) => fail(e.message));
    if (!res.ok) return res;

    const warnings = [];
    const db = makeDb(service);
    const save = (args) => saveRecord({ service, mode: "app", actor: { userId: context.user.id, isAdmin: true, system: true }, ...args });
    const assignedNotice = await findNotice(db, oldId, opp.id, "lecture_assigned");
    await retireNotice({ db, save, lecturerId: oldId, opportunityId: opp.id, kind: "lecture_assigned" }).catch(() => null);

    if (data.notify) {
      const date = fmt(dayOf(opp));
      const org = account?.account_name || "";
      const what = `ההרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${date}` : ""}`;
      const gone = await notifyLecturer({
        db, save, lecturerId: oldId, opportunityId: opp.id, kind: "assignment_released",
        title: "עדכון לגבי ההרצאה", message: `${what} הועברה למרצה אחר. תודה רבה, נשמח לחזור אליך בהזדמנות הבאה`,
        since: noticeTime(assignedNotice),
      }).catch(() => ({ ok: false }));
      const came = await sendAssignedNotice({ record: res.record, changed: (f) => f === "assigned_lecturer_id", db, save }).catch(() => ({ ok: false }));
      if (gone?.ok === false || came?.ok === false) warnings.push("ההחלפה נשמרה, אבל חלק מההודעות למרצים לא נשמרו");
    }

    // למרצה החדש אין בקשה פעילה על הפנייה — נרשמת תשובה ״זמין״ שניר תיעד בשיחה, כמו בשיבוץ ישיר (תגית ״שובץ ישירות״).
    const mine = rowsOf(await E.AvailabilityCheck.filter({ opportunity_id: opp.id, lecturer_id: data.lecturerId }, { limit: 20 }));
    const slot = opp.confirmed_datetime || res.record?.confirmed_datetime;
    if (!mine.some((c) => c.availability_request_status !== "cancelled") && slot) {
      const direct = await saveRecord({
        service, entity: "AvailabilityCheck", actor: { userId: context.user.id, isAdmin: true, directEntry: true, correction: true },
        data: {
          opportunity_id: opp.id, lecturer_id: data.lecturerId, delivery_status: "sent", delivery_channel: "phone",
          availability_request_status: "available", answered_by: "admin", answer_channel: "phone",
          proposed_datetime: slot,
        },
      }).catch((e) => ({ ok: false, errors: { _form: e?.message } }));
      if (!direct.ok) warnings.push(`ההחלפה נשמרה, אבל לא נרשמה תשובת זמינות למרצה החדש: ${Object.values(direct.errors || {})[0] || ""}`);
    }

    const from = before?.full_name || "המרצה הקודם";
    const to = after.full_name || "המרצה";
    const summary = [
      `החלפת מרצה: ${to} במקום ${from}`,
      data.notify ? "נשלחה הודעה לשני המרצים" : "לא נשלחה הודעה למרצים",
      opp.lecturer_payment_status === "paid" ? `שימו לב: התשלום למרצה כבר סומן כשולם (ל${from})` : "",
    ].filter(Boolean).join("\n");
    // יומן הפעילות (לא היסטוריית הטיפול): הודעת מערכת — מי, מתי ולמה.
    const logged = await E.InquiryLog.create({
      opportunity_id: opp.id, kind: "stage", text: summary,
      actor_id: context.user.id, actor_name: context.user.full_name || context.user.email || "", event_at: nowIL(),
    }).then(() => ({ ok: true })).catch(() => ({ ok: false }));
    if (!logged.ok) warnings.push("ההחלפה נשמרה, אבל הרישום ביומן הפעילות לא נשמר");
    return { ok: true, warnings };
  });
