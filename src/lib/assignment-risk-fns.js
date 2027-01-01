// מרצה שחוזר בו אחרי שיבוץ: המרצה מעדכן שאינו יכול, ההרצאה מסומנת ״בסיכון״ — והמרצה לא מוסר אוטומטית.
// ההחלטה אצל ניר: להשאיר את המרצה (אחרי שדיבר איתו), או להחליף מרצה (חזרה לשלב ההתאמה).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { findMyLecturer } from "@/lib/lecturer-access.server";

const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const rows = (r) => (Array.isArray(r) ? r : r?.items || []);

// הבקשה של המרצה המשובץ להרצאה — ממנה נגזר מצב הסיכון (תשובה שאינה ״זמין״ = בסיכון).
async function assignedCheckOf(service, opp) {
  const all = rows(await service.entities.AvailabilityCheck.filter({ opportunity_id: opp.id, lecturer_id: opp.assigned_lecturer_id }, { limit: 20 }));
  return all.find((c) => c.availability_request_status !== "cancelled" && c.delivery_status !== "draft") || null;
}

// המרצה המשובץ: ״אני כבר לא יכול/ה״ (withdraw) או ״בעצם אני כן יכול/ה״ (confirm). רק להרצאה שמשובצת אליו.
export const updateMyAssignment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64),
    action: z.enum(["withdraw", "confirm"]),
    note: z.string().trim().max(500).optional(),
  }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return fail("אין גישה");
    const service = context.getBase44().asServiceRole;
    const opp = await service.entities.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp || opp.assigned_lecturer_id !== me.id || opp.operational_status !== "assigned")
      return fail("ההרצאה הזו אינה משובצת אליך כרגע");
    const check = await assignedCheckOf(service, opp);
    if (!check) return fail("לא נמצאה בקשת הזמינות של ההרצאה. כדאי ליצור קשר עם ניר ישירות");
    const withdraw = data.action === "withdraw";
    return saveRecord({
      service,
      entity: "AvailabilityCheck",
      id: check.id,
      data: {
        availability_request_status: withdraw ? "unavailable" : "available",
        alt_datetime: null,
        response_note: withdraw ? data.note || null : null,
      },
      actor: { userId: context.user.id, lecturerId: me.id },
    });
  });

// ניר: אחרי שיחה עם המרצה — המרצה נשאר משובץ, והסימון ״בסיכון״ יורד (התשובה מתעדכנת ל״זמין״ בשמו).
export const adminKeepAssignedLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") return fail("אין לך הרשאה");
    const service = context.getBase44().asServiceRole;
    const opp = await service.entities.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp || !opp.assigned_lecturer_id || opp.operational_status !== "assigned") return fail("אין מרצה משובץ להרצאה הזו");
    const check = await assignedCheckOf(service, opp);
    if (!check) return fail("לא נמצאה בקשת הזמינות של המרצה המשובץ");
    if (check.availability_request_status === "available") return { ok: true };
    return saveRecord({
      service,
      entity: "AvailabilityCheck",
      id: check.id,
      data: { availability_request_status: "available", alt_datetime: null },
      actor: { userId: context.user.id, isAdmin: true },
    });
  });
