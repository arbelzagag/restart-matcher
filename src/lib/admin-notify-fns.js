// פעמון ההתראות של הצוות: רשימת ההתראות (כולל היסטוריה), סימון כנקרא וסימון הכול כנקרא.
// הרצאה שהסתיימה ותזכורת מעקב תלויות בשעון — הן נוצרות כאן, ברגע שהמועד שלהן הגיע.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { notifyAdmins } from "@/lib/schema/admin-notify.server";
import { nowIL, addHoursIL } from "@/lib/il-time";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
// ההרצאה נחשבת ״הסתיימה״ שעתיים אחרי שעת ההתחלה.
const LECTURE_HOURS = 2;
// לא יוצרים התראות על אירועים ישנים מזה (למשל בהפעלה הראשונה).
const LOOKBACK_DAYS = 14;
const HISTORY_LIMIT = 200;

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  return { service, actor };
}

// יוצר את ההתראות שהגיע זמנן: הרצאה שהסתיימה, ומעקב שהמועד שלו הגיע.
async function createDueNotices(service, known) {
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
}

const listNotices = async (service) =>
  rowsOf(await service.entities.AdminNotification.filter({}, { sort: "-event_at", limit: HISTORY_LIMIT }));

export const listAdminNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { service } = adminCtx(context);
    let rows = await listNotices(service);
    const known = new Set(rows.map((n) => n.event_key));
    await createDueNotices(service, known);
    rows = await listNotices(service);
    const seen = new Set();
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
