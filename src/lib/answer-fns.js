// תיעוד תשובה בשם מרצה — ניר דיבר עם המרצה (טלפון, וואטסאפ, פגישה) ומתעד את התשובה בעצמו.
// שני מקרים: למרצה כבר נשלחה בקשת זמינות (התשובה נרשמת עליה), או שלא נשלחה (״שיבוץ ישיר״ — נוצרת בקשה
// שכבר נענתה, בלי שום הודעה למרצה). מעבר השלב, ביטול שאר הבקשות בשיבוץ והודעת השיבוץ — כמו בתשובה של המרצה עצמו.
// הכל דרך שכבת השמירה. בשיבוץ ישיר — כלל מקל (directEntryBlockers): בלי ערכים, סימוני V וסימון השיחה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { adminCtx, recordAnswerCore } from "@/lib/schema/record-answer.server";
import { isDirectCheck } from "@/lib/answer-tag";
import { isActiveReason } from "@/lib/answer-reasons";
import { loadReasons } from "@/lib/reasons.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });

// ערוצים שבהם ניר יכול לתעד תשובה. ״אפליקציה״ שמור לתשובה של המרצה עצמו.
export const RECORD_CHANNELS = ["phone", "whatsapp", "meeting", "other"];


export const adminRecordAnswer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    outcome: z.enum(["available", "unavailable"]),
    channel: z.enum(RECORD_CHANNELS),
    // תיבת האישור בחלון — בלעדיה השרת לא שומר.
    confirmed: z.literal(true),
    // מועד שנקבע בשיחה, כשבפנייה עוד אין תאריך ושעה — נשמר בפנייה לפני התיעוד.
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    // ״לא זמין״: למה (לא חובה) — מפתח מרשימת הסיבות בהגדרות.
    declineReason: z.string().min(1).max(32).optional(),
    declineNote: z.string().trim().max(300).optional(),
  }))
  .handler(async ({ data, context }) => {
    const ctx = adminCtx(context);
    if (data.declineReason) {
      if (data.outcome !== "unavailable") return fail("סיבה רק לתשובה ״לא זמין״");
      if (!isActiveReason(await loadReasons(ctx.service, "decline_reasons"), data.declineReason)) return fail("הסיבה הזו כבר לא ברשימה");
    }
    const res = await recordAnswerCore(ctx, data);
    if (!res.ok || !data.declineReason) return res;
    // Base44 מתעלם בשקט משדה שעוד לא פורסם — בודקים שהסיבה באמת נשמרה.
    const saved = await ctx.service.entities.AvailabilityCheck.get(res.checkId).catch(() => null);
    return saved?.decline_reason === data.declineReason ? res : { ...res, warning: "התשובה נשמרה, אבל הסיבה לא נשמרה. צריך לפרסם מחדש את האפליקציה ב-Base44" };
  });

// ביטול סימון שניר תיעד (טעות) — רק לפני שיבוץ. בקשה שנשלחה למרצה חוזרת ל״ממתינה לתשובה״;
// ״שיבוץ ישיר״ (שלא נשלחה בו בקשה) מבוטל, כי אין בקשה אמיתית שהמרצה יכול לענות עליה.
export const adminClearRecordedAnswer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ checkId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const check = await service.entities.AvailabilityCheck.get(data.checkId).catch(() => null);
    if (!check) return fail("הבקשה לא נמצאה");
    if (check.answered_by !== "admin") return fail("את התשובה הזו המרצה נתן בעצמו — אי אפשר לבטל אותה מכאן");
    const opp = await service.entities.Opportunity.get(check.opportunity_id);
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה. כדי לבטל, יש לבטל קודם את השיבוץ (״החלפת מרצה״)");
    const direct = isDirectCheck(check);
    const res = await save("AvailabilityCheck", check.id, direct
      ? { availability_request_status: "cancelled" }
      : { availability_request_status: "pending", answered_by: null, answer_channel: null });
    return res.ok ? { ok: true } : res;
  });
