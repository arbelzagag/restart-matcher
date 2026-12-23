// פעמון ההתראות של הצוות: רשימת ההתראות (כולל היסטוריה), סימון כנקרא וסימון הכול כנקרא.
// התראות שתלויות בשעון או במצב הפנייה נוצרות כאן, ברגע שהגיע זמנן: הרצאה שהסתיימה, תזכורת מעקב,
// 48 שעות בלי תשובה ממרצים, הרצאה בעוד 3 ימים בלי מרצה, כל המרצים לא זמינים, ופנייה חדשה שלא טופלה 24 שעות.
// התראות על מצב (דחופות ורגילות) מסומנות ״טופל״ ברגע שהמצב כבר לא קיים.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { notifyAdmins } from "@/lib/schema/admin-notify.server";
import { nowIL, addHoursIL } from "@/lib/il-time";
import { listOpportunityViews } from "@/lib/views.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
// ההרצאה נחשבת ״הסתיימה״ שעתיים אחרי שעת ההתחלה.
const LECTURE_HOURS = 2;
// לא יוצרים התראות על אירועים ישנים מזה (למשל בהפעלה הראשונה).
const LOOKBACK_DAYS = 14;
const HISTORY_LIMIT = 200;
// ספים — מועמדים למסך ההגדרות בעתיד.
const NO_ANSWER_HOURS = 48;
const SOON_DAYS = 3;
const UNTOUCHED_HOURS = 24;
// התראות דחופות (אדום עד שמטפלים).
const URGENT = new Set(["assignment_at_risk", "no_answer", "no_lecturer_soon"]);
const ACTIVE = new Set(["חדשה", "פרטים אושרו", "ממתין לתשובות", "מרצה נבחר", "אושרה"]);

// מועד שמור (UTC, עם או בלי Z) → שעון ישראל בלי אזור זמן.
const toIL = (s) => (s ? nowIL(new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`)) : null);
const later = (a, b) => (a > b ? a : b);

// כל מצב שמצדיק התראה בפנייה פעילה: { kind, key, at, lecturerId?, note? }. אותה בדיקה קובעת גם ״טופל״.
function conditionsOf(v, now, touched) {
  const out = [];
  if (!ACTIVE.has(v.status)) return out;
  const created = toIL(v.createdDate) || now;
  // שיבוץ בסיכון: המרצה המשובץ עדכן שאינו יכול.
  if (v.assignmentAtRisk) out.push({ kind: "assignment_at_risk", key: `riskstate:${v.id}:${v.lecturer}`, at: now, lecturerId: v.lecturer });
  // 48 שעות בלי תשובה: בקשות שנשלחו ועדיין ממתינות, ואף מרצה לא אישר.
  const a = v.answers || {};
  const pendingSent = (v.invited || []).filter((r) => r.status === "pending" && r.sendStatus !== "draft" && r.sentAt).map((r) => toIL(r.sentAt)).sort();
  if (["ממתין לתשובות", "מרצה נבחר"].includes(v.status) && pendingSent.length && !a.approved && !a.interested) {
    const due = addHoursIL(pendingSent[0], NO_ANSWER_HOURS);
    if (due <= now) out.push({ kind: "no_answer", key: `noans:${v.id}:${pendingSent[0].slice(0, 16)}`, at: due, note: `${pendingSent.length}` });
  }
  // הרצאה בעוד 3 ימים (או פחות) ועדיין אין מרצה משובץ.
  if (!v.lecturer && v.status !== "אושרה" && v.date) {
    const lectureDay = v.date.slice(0, 10);
    const today = now.slice(0, 10);
    const from = addHoursIL(`${lectureDay}T09:00:00`, -24 * SOON_DAYS);
    if (lectureDay >= today && from <= now) out.push({ kind: "no_lecturer_soon", key: `soon:${v.id}:${lectureDay}`, at: later(from, created), note: lectureDay });
  }
  // כל המרצים שנשאלו לא זמינים.
  if (["ממתין לתשובות", "מרצה נבחר"].includes(v.status) && !a.approved && !a.interested && !a.alt && !a.pending && a.declined > 0) {
    out.push({ kind: "all_unavailable", key: `allno:${v.id}:${a.declined}`, at: now, note: `${a.declined}` });
  }
  // פנייה חדשה שלא טופלה 24 שעות: אין תיעוד טיפול ואין מעקב.
  if (v.status === "חדשה" && !touched.has(v.id) && !v.followupAt) {
    const due = addHoursIL(created, UNTOUCHED_HOURS);
    if (due <= now) out.push({ kind: "untouched", key: `new24:${v.id}`, at: due });
  }
  return out;
}

// פניות פעילות → המצבים הנוכחיים שלהן. מחזיר גם את קבוצת המפתחות הפעילים (לסימון ״טופל״).
async function watchState(service) {
  const views = await listOpportunityViews(service, { sales_status: { $nin: ["did_not_happen", "future_opportunity"] } });
  const fresh = views.filter((v) => v.status === "חדשה").map((v) => v.id);
  const acts = fresh.length
    ? rowsOf(await service.entities.CustomerActivity.filter({ opportunity_id: { $in: fresh } }, { limit: 2000 }))
    : [];
  const touched = new Set(acts.filter((x) => x.activity_type !== "internal_note").map((x) => x.opportunity_id));
  const now = nowIL();
  const conds = views.flatMap((v) => conditionsOf(v, now, touched).map((c) => ({ ...c, opportunityId: v.id })));
  return { conds, live: new Set(conds.map((c) => c.key)), riskOpps: new Set(views.filter((v) => v.assignmentAtRisk).map((v) => v.id)) };
}

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  return { service, actor };
}

// יוצר את ההתראות שהגיע זמנן: הרצאה שהסתיימה, ומעקב שהמועד שלו הגיע.
async function createDueNotices(service, known, conds) {
  const now = nowIL();
  const since = addHoursIL(now, -24 * LOOKBACK_DAYS);
  const save = (args) => saveRecord({ service, mode: "app", actor: { system: true }, ...args });
  const opps = rowsOf(await service.entities.Opportunity.filter({}, { sort: "-updated_date", limit: 1000 }));
  for (const o of opps) {
    if (o.operational_status === "assigned" && o.confirmed_datetime) {
      const endAt = addHoursIL(o.confirmed_datetime, LECTURE_HOURS);
      const key = `ended:${o.id}:${String(o.confirmed_datetime).slice(0, 16)}`;
      if (endAt && endAt <= now && endAt >= since && !known.has(key)) {
        await notifyAdmins(save, { kind: "lecture_ended", opportunityId: o.id, lecturerId: o.assigned_lecturer_id, eventAt: endAt, key });
      }
    }
    if (o.next_followup_at) {
      const at = String(o.next_followup_at).slice(0, 19);
      const key = `rem:${o.id}:${at.slice(0, 16)}`;
      if (at <= now && at >= since && !known.has(key)) {
        await notifyAdmins(save, { kind: "reminder", opportunityId: o.id, note: o.next_action, eventAt: at, key });
      }
    }
  }
  // מצבים: שיבוץ בסיכון נוצר מיד כשהמרצה מעדכן (בשרת), וכאן רק כשאין עליו כבר התראה.
  for (const c of conds) {
    if (known.has(c.key)) continue;
    if (c.kind === "assignment_at_risk" && known.has(`riskopp:${c.opportunityId}`)) continue;
    await notifyAdmins(save, { kind: c.kind, opportunityId: c.opportunityId, lecturerId: c.lecturerId, note: c.note, eventAt: c.at, key: c.key });
  }
}

const listNotices = async (service) =>
  rowsOf(await service.entities.AdminNotification.filter({}, { sort: "-event_at", limit: HISTORY_LIMIT }));

export const listAdminNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service } = adminCtx(context);
    let rows = await listNotices(service);
    const { conds, live, riskOpps } = await watchState(service);
    const known = new Set(rows.map((n) => n.event_key));
    // התראת ״שיבוץ בסיכון״ שכבר נוצרה מעדכון המרצה מכסה את הפנייה.
    rows.filter((n) => n.kind === "assignment_at_risk").forEach((n) => known.add(`riskopp:${n.opportunity_id}`));
    await createDueNotices(service, known, conds);
    rows = await listNotices(service);
    const seen = new Set();
    // ״טופל״: התראה על מצב שכבר לא קיים בפנייה.
    const resolved = (n) => {
      if (n.kind === "assignment_at_risk") return !riskOpps.has(n.opportunity_id);
      if (["no_answer", "no_lecturer_soon", "all_unavailable", "untouched"].includes(n.kind)) return !live.has(n.event_key);
      return false;
    };
    return rows
      .filter((n) => !seen.has(n.event_key) && seen.add(n.event_key))
      .sort((a, b) => String(b.event_at).localeCompare(String(a.event_at)))
      .map((n) => ({
        id: n.id,
        kind: n.kind,
        opportunityId: n.opportunity_id,
        lecturerId: n.lecturer_id || "",
        answer: n.answer || "",
        note: n.note || "",
        at: String(n.event_at || "").slice(0, 19),
        read: !!n.read_at,
        urgent: URGENT.has(n.kind),
        resolved: resolved(n),
      }));
  });

// סימון התראות כנקראו — אחת (בלחיצה) או כמה (״סמן הכול כנקרא״).
export const markAdminNotificationsRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(HISTORY_LIMIT) }))
  .handler(async ({ data, context }) => {
    const { service, actor } = adminCtx(context);
    const readAt = new Date().toISOString();
    let ok = 0;
    for (const id of data.ids) {
      const res = await saveRecord({ service, entity: "AdminNotification", id, data: { read_at: readAt }, actor }).catch(() => null);
      if (res?.ok) ok += 1;
    }
    return { ok: true, count: ok };
  });
