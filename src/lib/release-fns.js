// ביטול שיבוץ / החלפת מרצה — פעולה מפורשת של ניר, במקום ״חזרה לשלב קודם״.
// סדר הפעולות: הבקשה של המרצה נסגרת → השיבוץ משתחרר (השלב מחושב מהתשובות שנשארו) →
// הודעה למרצה בנוסח שניר אישר → תיעוד בפנייה → ביטול ליומן במייל, אם ניר ביקש.
// כשל בסגירת הבקשה או בשחרור — שום דבר לא משתנה. כשל בהודעה, בתיעוד או במייל — מוחזר כאזהרה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { nowIL } from "@/lib/il-time";
import { makeDb } from "@/lib/schema/db.server";
import { findNotice, noticeTime, notifyLecturer, retireNotice } from "@/lib/schema/notify.server";
import { stageOf } from "@/lib/views.server";
import { stageByStatus } from "@/lib/stages";
import { assignmentValuesOf } from "@/lib/assignment-template";
import { buildIcs } from "@/lib/ics.server";
import { RELEASE_REASONS, RELEASE_LIMITS, releaseReasonLabel } from "@/lib/release-assignment";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const html = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");

export const adminReleaseAssignment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    reason: z.enum(RELEASE_REASONS.map((r) => r.key)),
    note: z.string().trim().max(RELEASE_LIMITS.note).optional(),
    title: z.string().trim().min(1).max(RELEASE_LIMITS.title),
    message: z.string().trim().min(1).max(RELEASE_LIMITS.message),
    calendarCancel: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") return fail("אין לך הרשאה לבטל שיבוץ");
    const service = context.getBase44().asServiceRole;
    const E = service.entities;
    const actor = { userId: context.user.id, isAdmin: true };
    const system = { ...actor, system: true };

    const opp = await E.Opportunity.get(data.id).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.operational_status !== "assigned" || !opp.assigned_lecturer_id) return fail("אין בפנייה שיבוץ פעיל לבטל, רעננו את המסך");
    const lecturerId = opp.assigned_lecturer_id;
    // מרצה משובץ שנמחק מהמערכת (למשל בלוח הבקרה של Base44): ההחלפה עדיין עובדת — בלי הודעה ובלי מייל, כי אין למי.
    const lecturerGone = !(await E.Lecturer.get(lecturerId).catch(() => null));

    // 1. הבקשה של המרצה נסגרת — כדי שלא יופיע שוב כמי שאישר, ולא יוכל לענות עליה.
    const checks = rowsOf(await E.AvailabilityCheck.filter({ opportunity_id: opp.id, lecturer_id: lecturerId }, { limit: 20 }))
      .filter((c) => c.availability_request_status !== "cancelled");
    const done = [];
    const undo = async () => {
      for (const c of done) await E.AvailabilityCheck.update(c.id, { availability_request_status: c.availability_request_status, responded_at: c.responded_at ?? null });
    };
    for (const c of checks) {
      const res = await saveRecord({
        service, entity: "AvailabilityCheck", id: c.id, actor: system,
        // בלי responded_at: בקשה שבוטלה לא יכולה לשאת מועד תשובה, והוא נמחק אוטומטית בשמירה.
        // המרצה ששחררו את השיבוץ שלו אינו ״אמר כן בפעם הקודמת״ — לא יוצע לשאול אותו שוב.
        data: { availability_request_status: "cancelled", previous_answer: null, previous_proposed_datetime: null },
      }).catch((e) => fail(e.message));
      if (!res.ok) {
        await undo();
        return fail("סגירת הבקשה של המרצה נכשלה, השיבוץ לא בוטל. נסו שוב");
      }
      done.push(c);
    }

    // 2. שחרור השיבוץ. השלב התפעולי מחושב בשמירה מהתשובות שנשארו (יש מי שאישר מועד → ממתינה לשיבוץ).
    // המועד המאושר שייך לשיבוץ שבוטל — בשיבוץ הבא הוא נקבע מחדש.
    const released = await saveRecord({
      service, entity: "Opportunity", id: opp.id, actor,
      data: { assigned_lecturer_id: null, confirmed_datetime: null },
    }).catch((e) => fail(e.message));
    if (!released.ok) {
      await undo();
      return released;
    }

    const warnings = [];
    const db = makeDb(service);
    const save = (args) => saveRecord({ service, mode: "app", actor: system, ...args });
    const [lecturer, account, contact] = await Promise.all([
      E.Lecturer.get(lecturerId).catch(() => null),
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    ]);

    // 3. הודעה למרצה בתוך המערכת — בנוסח שניר ראה ואישר.
    if (!lecturerGone) {
      const assignedNotice = await findNotice(db, lecturerId, opp.id, "lecture_assigned");
      // ״מחכה לך הרצאה חדשה״ כבר לא נכונה — יורדת מהמסך לפני הודעת הביטול.
      await retireNotice({ db, save, lecturerId, opportunityId: opp.id, kind: "lecture_assigned" });
      const notice = await notifyLecturer({
        db, save, lecturerId, opportunityId: opp.id, kind: "assignment_released",
        title: data.title, message: data.message, since: noticeTime(assignedNotice),
      }).catch(() => ({ ok: false }));
      if (notice && !notice.ok) warnings.push("ההודעה למרצה לא נשמרה");
    }

    // 4. ביטול ליומן במייל — רק אם ניר ביקש (המערכת לא יודעת אם נשלח לו זימון ליומן).
    let mailed = false;
    if (data.calendarCancel && !lecturerGone) {
      const { values, date, time } = assignmentValuesOf(opp, lecturer, account, contact);
      if (!lecturer?.email) warnings.push("למרצה אין כתובת מייל, לא נשלח ביטול ליומן");
      else if (!date) warnings.push("אין מועד להרצאה, לא נשלח ביטול ליומן");
      else {
        const ics = buildIcs({
          uid: opp.id, date, time, cancel: true,
          title: [values["נושא"], values["ארגון"]].filter(Boolean).join(" · ") || "הרצאה",
          description: data.message, location: values["מיקום"],
        });
        const res = await service.integrations.Core.SendEmail({
          to: lecturer.email,
          subject: data.title,
          body: `<div dir="rtl" style="font-family:Assistant,Arial,sans-serif;font-size:15px;line-height:1.6">${html(data.message)}</div>`,
          attachments: [{ filename: "cancel.ics", content: Buffer.from(ics, "utf-8").toString("base64") }],
          category: "transactional",
        }).catch((e) => ({ success: false, message: e?.message }));
        if (res?.success === false) warnings.push("מייל הביטול ליומן לא נשלח");
        else mailed = true;
      }
    }

    // מרצים שהבקשה שלהם נסגרה בשיבוץ שבוטל — ניר יכול לפנות אליהם שוב (לא נשלח להם כלום אוטומטית).
    const all = rowsOf(await E.AvailabilityCheck.filter({ opportunity_id: opp.id, delivery_status: { $ne: "draft" } }, { limit: 500 }));
    const liveIds = new Set(all.filter((c) => c.availability_request_status !== "cancelled").map((c) => c.lecturer_id));
    const closedIds = [...new Set(all.filter((c) => c.availability_request_status === "cancelled").map((c) => c.lecturer_id))]
      .filter((id) => id && id !== lecturerId && !liveIds.has(id));
    const closedRows = closedIds.length ? rowsOf(await E.Lecturer.filter({ id: { $in: closedIds } }, { limit: 100 })) : [];
    const closed = closedRows.map((l) => ({ id: l.id, name: l.full_name || "" }));

    // מרצים שאמרו ״זמין״ לפני השיבוץ שבוטל — נשאלים שוב אוטומטית על המועד הנוכחי, כדי שהפנייה לא תיתקע בלי בקשות.
    const when = opp.requested_date && opp.requested_time ? `${opp.requested_date}T${String(opp.requested_time).slice(0, 5)}:00` : "";
    const reasked = [];
    if (when) {
      // מי שאישר, וגם מי שעוד לא ענה כשהשיבוץ סגר את הבקשה שלו (לא מי שסירב, ולא מי שניר הסיר ידנית).
      const live = new Set(all.filter((c) => c.availability_request_status !== "cancelled").map((c) => c.lecturer_id));
      const targets = all.filter((c) => c.availability_request_status === "cancelled" && ["available", "pending"].includes(c.previous_answer) &&
        c.lecturer_id !== lecturerId && !live.has(c.lecturer_id) && !(c.response_note || "").includes("הבקשה הוקפאה"));
      for (const c of [...new Map(targets.map((c) => [c.lecturer_id, c])).values()]) {
        const r = await saveRecord({ service, entity: "AvailabilityCheck", id: c.id, actor: system, data: {
          availability_request_status: "pending", proposed_datetime: when, alt_datetime: null, response_note: null, responded_at: null, sent_at: new Date().toISOString(),
        } }).catch(() => ({ ok: false }));
        if (r.ok) reasked.push(c.lecturer_id);
      }
    }
    const reaskedNames = closed.filter((l) => reasked.includes(l.id)).map((l) => l.name);

    // 5. תיעוד בפנייה: מי, מתי ולמה (הערה פנימית — לא משנה את מצב הטיפול מול הלקוח).
    const name = lecturer?.full_name || (lecturerGone ? "מרצה שנמחק מהמערכת" : "המרצה");
    const summary = [
      `השיבוץ של ${name} בוטל. סיבה: ${releaseReasonLabel(data.reason)}${data.note ? ` — ${data.note}` : ""}`,
      lecturerGone ? "המרצה נמחק מהמערכת, לכן לא נשלחה לו הודעה" : `נשלחה למרצה הודעה במערכת${mailed ? " ומייל ביטול ליומן" : ""}`,
      reaskedNames.length ? `נשאלו שוב אוטומטית: ${reaskedNames.join(", ")}` : closed.length ? `בקשות שנסגרו בשיבוץ הקודם: ${closed.map((l) => l.name).join(", ")}` : "",
    ].filter(Boolean).join("\n");
    // יומן הפעילות (לא היסטוריית הטיפול): הודעת מערכת — מי, מתי ולמה.
    const logged = await E.InquiryLog.create({
      opportunity_id: opp.id, kind: "stage", text: summary,
      actor_id: context.user.id, actor_name: context.user.full_name || context.user.email || "", event_at: nowIL(),
    }).then(() => ({ ok: true })).catch(() => ({ ok: false }));
    if (!logged.ok) warnings.push("הרישום ביומן הפעילות לא נשמר");

    const fresh = await E.Opportunity.get(opp.id).catch(() => released.record);
    return { ok: true, stage: stageByStatus(stageOf(fresh)).num, closed: closed.filter((l) => !reasked.includes(l.id)), reasked: reaskedNames, warnings, lecturerGone };
  });