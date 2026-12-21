// שיבוץ מרצה להזדמנות — כל הבדיקות בשרת, דרך שכבת השמירה. מחזיר גם את מצב ההודעות לכל ערוץ.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { assignmentValuesOf } from "@/lib/assignment-template";
import { assignGate } from "@/lib/assign-gate";
import { defaultLecturerFee, lecturerFeeError } from "@/lib/payment-split";
import { loadTiers, loadTemplate } from "@/lib/settings-fns";
import { clientConfirmationOf } from "@/lib/client-confirmation";

const CLOSED = ["completed", "cancelled", "not_held"];

export const adminAssignLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    noCharge: z.boolean().optional(),
    clientApproved: z.boolean().optional(),
    // התגמול למרצה להזדמנות הזו. בלי ערך — לפי מפתח התשלומים הקבוע.
    lecturerFee: z.number().min(0).max(10_000_000).nullable().optional(),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") return { ok: false, errors: { _form: "אין לך הרשאה לשבץ מרצים" } };
    const service = context.getBase44().asServiceRole;
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp) return { ok: false, errors: { _form: "ההזדמנות לא נמצאה" } };
    if (CLOSED.includes(opp.operational_status) || opp.sales_status === "did_not_happen")
      return { ok: false, errors: { _form: "ההזדמנות כבר נסגרה — אי אפשר לשבץ אליה" } };
    if (opp.assigned_lecturer_id && opp.assigned_lecturer_id !== data.lecturerId)
      return { ok: false, errors: { _form: "כבר שובץ מרצה אחר להרצאה הזו, רעננו את המסך" } };

    let record = opp;
    // לחיצה חוזרת על אותו מרצה — השיבוץ כבר קיים, לא נוצר שיבוץ כפול.
    if (opp.assigned_lecturer_id !== data.lecturerId) {
      // שיבוץ סופי: מחיר שסוכם או סימון מפורש ״ללא חיוב ללקוח״, ואישור ניר שהלקוח אישר את הפרטים.
      const gate = assignGate(opp, data);
      if (gate) return { ok: false, errors: gate };
      const noCharge = data.noCharge === true || opp.no_client_charge === true || opp.is_volunteer === true;
      const fee = lecturerFeeFor(opp, data.lecturerFee, await loadTiers(service));
      if (fee.error) return { ok: false, errors: { lecturer_fee: fee.error } };
      const res = await saveRecord({
        service,
        entity: "Opportunity",
        id: opp.id,
        data: {
          assigned_lecturer_id: data.lecturerId,
          ...(opp.quoted_amount == null && noCharge ? { no_client_charge: true } : {}),
          ...("value" in fee ? { lecturer_fee: fee.value } : {}),
          client_details_confirmed_at: new Date().toISOString(),
          client_details_confirmed_by: context.user.id,
        },
        actor: { userId: context.user.id, isAdmin: true },
      });
      if (!res.ok) return res;
      record = res.record;
    } else if (data.lecturerFee != null && opp.is_volunteer !== true && data.lecturerFee !== opp.lecturer_fee) {
      // המרצה כבר משובץ וניר שינה את התגמול בחלון — שומרים את התגמול החדש להזדמנות הזו.
      const err = lecturerFeeError(opp.quoted_amount, data.lecturerFee);
      if (err) return { ok: false, errors: { lecturer_fee: err } };
      const res = await saveRecord({
        service, entity: "Opportunity", id: opp.id, data: { lecturer_fee: data.lecturerFee },
        actor: { userId: context.user.id, isAdmin: true },
      });
      if (!res.ok) return res;
      record = res.record;
    }

    const [lecturer, account, contact, notices, clientTpl, waTpl] = await Promise.all([
      E.Lecturer.get(data.lecturerId).catch(() => null),
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
      E.LecturerNotification.filter({ lecturer_id: data.lecturerId, opportunity_id: opp.id, kind: "lecture_assigned" }, { limit: 1 }),
      loadTemplate(service, "client_confirmation_email"),
      loadTemplate(service, "assignment_whatsapp"),
    ]);
    const noticeSaved = (Array.isArray(notices) ? notices : notices?.items || []).length > 0;
    return {
      ok: true,
      channels: {
        inApp: { status: noticeSaved ? "sent" : "failed" },
        whatsapp: { status: "not_connected", phone: lecturer?.phone || "" },
        lecturer: { name: lecturer?.full_name || "", email: lecturer?.email || "", phone: lecturer?.phone || "" },
        values: assignmentValuesOf(record, lecturer, account, contact).values,
        clientEmail: clientConfirmationOf(record, lecturer, account, contact, clientTpl),
        whatsappTemplate: waTpl.body,
      },
    };
  });
// התגמול שיישמר למרצה בשיבוץ. הרצאה בהתנדבות — בלי תגמול. יש מחיר — הסכום שניר קבע, או לפי המפתח הקבוע.
// אין מחיר (״ללא חיוב ללקוח״) — רק סכום שניר הזין; אחרת נשאר השכר שהוצע בבקשת הזמינות.
export function lecturerFeeFor(opp, requested, tiers) {
  if (opp.is_volunteer === true) return {};
  const err = lecturerFeeError(opp.quoted_amount, requested);
  if (err) return { error: err };
  if (requested != null) return { value: requested };
  if (opp.quoted_amount != null) return { value: defaultLecturerFee(opp.quoted_amount, tiers) };
  return {};
}
