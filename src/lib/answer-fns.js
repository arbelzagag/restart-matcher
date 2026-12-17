// תיעוד תשובה בשם מרצה — ניר דיבר עם המרצה (טלפון, וואטסאפ, פגישה) ומתעד את התשובה בעצמו.
// שני מקרים: למרצה כבר נשלחה בקשת זמינות (התשובה נרשמת עליה), או שלא נשלחה (״שיבוץ ישיר״ — נוצרת בקשה
// שכבר נענתה, בלי שום הודעה למרצה). מעבר השלב, ביטול שאר הבקשות בשיבוץ והודעת השיבוץ — כמו בתשובה של המרצה עצמו.
// הכל דרך שכבת השמירה, עם אותם חוקים של שליחת בקשה (צ׳קליסט, מרצה פעיל, נעילה אחרי שיבוץ).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { sendBlockersOf } from "@/lib/availability-rule";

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
    // חריגה מפורשת מתאריך, שעה ומחיר — כמו בשליחת בקשות (רלוונטי רק לבקשה חדשה).
    override: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => {
    const { service, save } = adminCtx(context);
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.assigned_lecturer_id) return fail("כבר שובץ מרצה לפנייה");

    const date = opp.requested_date ? String(opp.requested_date).slice(0, 10) : "";
    const time = opp.requested_time || "";
    const proposed = date && time ? `${date}T${time}:00` : null;
    // אישור זמינות הוא תמיד למועד מסוים — בלי מועד אין מה לאשר ואי אפשר לשבץ.
    if (data.outcome === "available" && !proposed) return fail("יש לקבוע תאריך ושעה בפרטי ההזמנה לפני תיעוד אישור זמינות");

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

    // שיבוץ ישיר: אותם תנאים כמו שליחת בקשה (שיחה תועדה, צ׳קליסט, אין שיבוץ) — נבדקים לפני כל שינוי.
    const [account, contact, values] = await Promise.all([
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
      E.OpportunityValue.filter({ opportunity_id: opp.id }, { limit: 5 }),
    ]);
    const blockers = sendBlockersOf(opp, account, contact, { override: !!data.override, valueIds: rowsOf(values).map((v) => v.value_id) });
    if (blockers.length) return fail(blockers[0]);

    // ההזמנה מאושרת לפני שמירת התשובה, כדי שהתשובה תעביר את הפנייה לממתינה לשיבוץ (כמו תשובה רגילה).
    const before = { sales_status: opp.sales_status, operational_status: opp.operational_status };
    const preAssign = ["coordinating", "availability_received", "awaiting_assignment"];
    const approving = opp.sales_status !== "approved" || !preAssign.includes(opp.operational_status);
    if (approving) {
      const res = await save("Opportunity", opp.id, { sales_status: "approved", operational_status: "coordinating" });
      if (!res.ok) return res;
    }

    // הבקשה ״נמסרה״ באותו ערוץ שבו ניר דיבר עם המרצה — לא נשלחת שום הודעה מהמערכת.
    const delivery = { delivery_status: "sent", delivery_channel: data.channel };
    const res = existing
      ? await save("AvailabilityCheck", existing.id, { ...delivery, ...answer }, { sendOverride: !!data.override })
      : await save("AvailabilityCheck", undefined, { opportunity_id: opp.id, lecturer_id: data.lecturerId, ...delivery, ...answer }, { sendOverride: !!data.override });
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
