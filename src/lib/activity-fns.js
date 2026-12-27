// תיעוד הקשר עם הלקוח: כל פעילות נשמרת כרשומה חדשה (אין עריכה או מחיקה של היסטוריה).
// מעקב יחיד לפנייה — בשדות הקיימים next_followup_at / next_action. מעקב פעיל אינו מוחלף בלי אישור מפורש.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { pastDateError } from "@/lib/schedule-rules";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const idSchema = z.string().min(1).max(64);

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  const save = (entity, id, data) => saveRecord({ service, entity, id, data, actor });
  return { service, save };
}

export const listInquiryActivities = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const { service } = adminCtx(context);
    const [opp, rows] = await Promise.all([
      service.entities.Opportunity.get(data.id),
      service.entities.CustomerActivity.filter({ opportunity_id: data.id }, { sort: "-created_date", limit: 200 }),
    ]);
    return {
      activities: rowsOf(rows).map((a) => ({
        id: a.id,
        activity_type: a.activity_type,
        outcome: a.outcome,
        summary: a.summary || "",
        author_name: a.author_name || "",
        created_date: a.created_date,
        followup_at: a.followup_at || null,
        followup_action: a.followup_action || "",
      })),
      followup: opp.next_followup_at ? { at: opp.next_followup_at, action: opp.next_action || "" } : null,
    };
  });

export const adminLogActivity = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: idSchema,
    activity_type: z.enum(["phone", "whatsapp", "email", "internal_note"]),
    outcome: z.enum(["no_answer", "in_progress", "awaiting_client", "no_open_treatment", "no_change"]),
    summary: z.string().trim().min(1).max(4000),
    followup: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
      action: z.string().trim().min(1).max(300),
    }).optional(),
    replaceFollowup: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    if (data.followup && pastDateError(data.followup.date)) return { ok: false, errors: { followup: "אי אפשר לקבוע מעקב לתאריך שכבר עבר" } };
    const opp = await service.entities.Opportunity.get(data.id);
    const followupAt = data.followup ? `${data.followup.date}T${data.followup.time}:00` : null;
    if (followupAt && opp.next_followup_at && !data.replaceFollowup) {
      return { ok: false, conflict: { at: opp.next_followup_at, action: opp.next_action || "" } };
    }
    const res = await save("CustomerActivity", undefined, {
      opportunity_id: opp.id,
      activity_type: data.activity_type,
      outcome: data.activity_type === "internal_note" ? "no_change" : data.outcome,
      summary: data.summary,
      author_id: context.user.id,
      author_name: context.user.full_name || context.user.email || "",
      followup_at: followupAt,
      followup_action: data.followup?.action || null,
    });
    if (!res.ok) return res;
    if (followupAt) {
      const f = await save("Opportunity", opp.id, { next_followup_at: followupAt, next_action: data.followup.action });
      if (!f.ok) return { ok: false, saved: true, errors: { _form: "התיעוד נשמר, אך המעקב לא נשמר" } };
    }
    return { ok: true };
  });

// סיום המעקב הפעיל — התיעוד שבו נקבע נשאר בהיסטוריה.
export const adminClearFollowup = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const { save } = adminCtx(context);
    const res = await save("Opportunity", data.id, { next_followup_at: null, next_action: null });
    return res.ok ? { ok: true } : res;
  });