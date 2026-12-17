// תיעוד תשובה בשם מרצה — ניר דיבר עם המרצה (טלפון, וואטסאפ, פגישה) ומתעד את התשובה בעצמו.
// שני מקרים: למרצה כבר נשלחה בקשת זמינות (התשובה נרשמת עליה), או שלא נשלחה (״שיבוץ ישיר״ — נוצרת בקשה
// שכבר נענתה, בלי שום הודעה למרצה). מעבר השלב, ביטול שאר הבקשות בשיבוץ והודעת השיבוץ — כמו בתשובה של המרצה עצמו.
// הכל דרך שכבת השמירה. בשיבוץ ישיר — כלל מקל (directEntryBlockers): בלי ערכים, סימוני V וסימון השיחה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { directEntryBlockers } from "@/lib/availability-rule";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });

// ערוצים שבהם ניר יכול לתעד תשובה. ״אפליקציה״ שמור לתשובה של המרצה עצמו.
export const RECORD_CHANNELS = ["phone", "whatsapp", "meeting", "other"];

function adminCtx(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  const service = context.getBase44().asServiceRole;
  const actor = { userId: context.user.id, isAdmin: true };
  const save = (entity, id, data, extra = {}) => saveRecord({ service, entity, id, data, actor: { ...actor, ...extra } });
  return { service, save };
}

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
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");

    // מועד שניר סגר בשיחה ועוד לא היה בפנייה — נשמר בפנייה (ונחשב מאושר, כמו פרט שניר הזין בעצמו).
    let record = opp;
    if ((data.date || data.time) && (!opp.requested_date || !opp.requested_time)) {
      if (!data.date || !data.time) return fail("יש למלא גם תאריך וגם שעה");
      const confirmed = [...new Set([...(opp.confirmed_fields || []), "date", "time"])];
      const res = await save("Opportunity", opp.id, { requested_date: data.date, requested_time: data.time, confirmed_fields: confirmed });
      if (!res.ok) return res;
      record = res.record || { ...opp, requested_date: data.date, requested_time: data.time };
    }

    const date = record.requested_date ? String(record.requested_date).slice(0, 10) : "";
    const time = record.requested_time || "";
    const proposed = date && time ? `${date}T${time}:00` : null;
    // אישור זמינות הוא תמיד למועד מסוים — בלי מועד אין מה לאשר ואי אפשר לשבץ.
    if (data.outcome === "available" && !proposed) return fail("יש לקבוע תאריך ושעה לפני תיעוד אישור זמינות");

    const checks = rowsOf(await E.AvailabilityCheck.filter({ opportunity_id: opp.id, lecturer_id: data.lecturerId }, { limit: 20 }));
    const existing = checks.find((c) => c.availability_request_status !== "cancelled");
    const answer = {
      availability_request_status: data.outcome,
      answered_by: "admin",
      answer_channel: data.channel,
      alt_datetime: null,
      response_note: null,
      // ״זמין״ = זמין למועד הנוכחי של הפנייה (גם אם הבקשה נשלחה במועד פתוח או למועד קודם).
      ...(data.outcome === "available" ? { proposed_datetime: proposed } : {}),
    };

    // בקשה שכבר נשלחה — רק התשובה נרשמת.
    if (existing && existing.delivery_status !== "draft") {
      const res = await save("AvailabilityCheck", existing.id, answer);
      return res.ok ? { ok: true, checkId: existing.id } : res;
    }

    // בלי בקשה שנשלחה, ״לא זמין״ אינו מידע שצריך לשמור — אין מה לסגור.
    if (data.outcome !== "available") return fail("אפשר לתעד ״לא זמין״ רק למרצה שנשלחה לו בקשת זמינות");

    // שיבוץ ישיר: כלל מקל — בלי ערכים, סימוני V וסימון השיחה, אבל עם כל מה שההרצאה צריכה כדי לקרות.
    const [account, contact] = await Promise.all([
      record.account_id ? E.Account.get(record.account_id).catch(() => null) : null,
      record.requester_contact_id ? E.Contact.get(record.requester_contact_id).catch(() => null) : null,
    ]);
    const blockers = directEntryBlockers(record, account, contact);
    if (blockers.length) return fail(blockers[0]);

    // ההזמנה מאושרת לפני שמירת התשובה, כדי שהתשובה תעביר את הפנייה לממתינה לשיבוץ (כמו תשובה רגילה).
    // ניר דיבר עם הלקוח — השיחה נרשמת כמתקיימת אם עוד לא סומנה.
    const before = { sales_status: record.sales_status, operational_status: record.operational_status, call_completed_at: record.call_completed_at ?? null };
    const preAssign = ["coordinating", "availability_received", "awaiting_assignment"];
    const approving = record.sales_status !== "approved" || !preAssign.includes(record.operational_status) || !record.call_completed_at;
    if (approving) {
      const res = await save("Opportunity", opp.id, {
        sales_status: "approved",
        operational_status: preAssign.includes(record.operational_status) && record.sales_status === "approved" ? record.operational_status : "coordinating",
        ...(record.call_completed_at ? {} : { call_completed_at: new Date().toISOString() }),
      });
      if (!res.ok) return res;
    }

    // הבקשה ״נמסרה״ באותו ערוץ שבו ניר דיבר עם המרצה — לא נשלחת שום הודעה מהמערכת.
    const delivery = { delivery_status: "sent", delivery_channel: data.channel };
    const res = existing
      ? await save("AvailabilityCheck", existing.id, { ...delivery, ...answer }, { directEntry: true })
      : await save("AvailabilityCheck", undefined, { opportunity_id: opp.id, lecturer_id: data.lecturerId, ...delivery, ...answer }, { directEntry: true });
    if (!res.ok) {
      // התשובה לא נשמרה — ההזמנה חוזרת למצבה הקודם, כדי שלא יישאר אישור בלי מרצה.
      if (approving) await save("Opportunity", opp.id, before).catch(() => null);
      return res;
    }
    return { ok: true, checkId: res.record?.id || existing?.id };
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
    const direct = RECORD_CHANNELS.includes(check.delivery_channel);
    const res = await save("AvailabilityCheck", check.id, direct
      ? { availability_request_status: "cancelled" }
      : { availability_request_status: "pending", answered_by: null, answer_channel: null });
    return res.ok ? { ok: true } : res;
  });
