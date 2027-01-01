// שיבוץ ישיר — ניר כבר תיאם את הזמינות בשיחה עם המרצה, ומשבץ בצעד אחד.
// לא נשמר כלום עד שניר מאשר בחלון השיבוץ: אז נרשמת הזמינות ומיד אחריה השיבוץ.
// אם השיבוץ נכשל — הזמינות שנרשמה מבוטלת והפנייה חוזרת למצבה, כדי שהמרצה לא יראה תשובה שלא נתן.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { RECORD_CHANNELS } from "@/lib/answer-fns";
import { adminCtx, recordAnswerCore } from "@/lib/schema/record-answer.server";
import { assignLecturerCore } from "@/lib/schema/assign-lecturer.server";
import { assignGate } from "@/lib/assign-gate";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const pick = (rec, keys) => Object.fromEntries(keys.map((k) => [k, rec[k] ?? null]));

// השדות שהתיעוד עשוי לשנות — נשמרים לפני, ומוחזרים אם השיבוץ נכשל.
const CHECK_KEYS = ["availability_request_status", "answered_by", "answer_channel", "alt_datetime", "response_note", "proposed_datetime", "delivery_status", "delivery_channel"];
const OPP_KEYS = ["sales_status", "operational_status", "call_completed_at"];
const SLOT_KEYS = ["requested_date", "requested_time", "confirmed_fields"];

export const adminDirectAssign = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    channel: z.enum(RECORD_CHANNELS),
    confirmed: z.literal(true),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    noCharge: z.boolean().optional(),
    clientApproved: z.boolean().optional(),
    // התגמול למרצה להזדמנות הזו. בלי ערך — לפי מפתח התשלומים הקבוע.
    lecturerFee: z.number().min(0).max(10_000_000).nullable().optional(),
  }))
  .handler(async ({ data, context }) => {
    const ctx = adminCtx(context);
    const E = ctx.service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");

    // שער השיבוץ נבדק קודם — כך כמעט אף פעם לא נגיע לרישום זמינות שצריך לבטל.
    const slot = data.date && data.time && (!opp.requested_date || !opp.requested_time)
      ? { requested_date: data.date, requested_time: data.time } : null;
    const gate = assignGate({ ...opp, ...slot }, data);
    if (gate) return { ok: false, errors: gate };

    const checks = rowsOf(await E.AvailabilityCheck.filter({ opportunity_id: opp.id, lecturer_id: data.lecturerId }, { limit: 20 }));
    const existing = checks.find((c) => c.availability_request_status !== "cancelled");
    const checkBefore = existing ? pick(existing, CHECK_KEYS) : null;
    const oppBefore = pick(opp, slot ? [...OPP_KEYS, ...SLOT_KEYS] : OPP_KEYS);

    const rec = await recordAnswerCore(ctx, { ...data, outcome: "available" });
    if (!rec.ok) return rec;

    const res = await assignLecturerCore(context, data);
    if (res.ok) return res;

    // השיבוץ נכשל — מבטלים את רישום הזמינות. בקשה שנוצרה עכשיו מבוטלת (ונעלמת אצל המרצה), בקשה קיימת חוזרת למצבה.
    if (checkBefore) await ctx.save("AvailabilityCheck", existing.id, checkBefore).catch(() => null);
    else if (rec.checkId) await ctx.save("AvailabilityCheck", rec.checkId, { availability_request_status: "cancelled" }).catch(() => null);
    await ctx.save("Opportunity", opp.id, oppBefore).catch(() => null);
    return res;
  });