// שיבוץ מרצה להזדמנות — כל הבדיקות בשרת, דרך שכבת השמירה. מחזיר גם את מצב ההודעות לכל ערוץ.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { assignmentValuesOf } from "@/lib/assignment-template";

const CLOSED = ["completed", "cancelled", "not_held"];
const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
const fmtTime = (d) => (d && d.length > 15 ? d.slice(11, 16) : "");

export const adminAssignLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    noCharge: z.boolean().optional(),
    clientApproved: z.boolean().optional(),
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
      const noCharge = data.noCharge === true || opp.no_client_charge === true || opp.is_volunteer === true;
      if (opp.quoted_amount == null && !noCharge)
        return { ok: false, errors: { quoted_amount: "לפני שיבוץ סופי יש להזין מחיר שסוכם עם הלקוח, או לסמן ״ללא חיוב ללקוח״" } };
      if (data.clientApproved !== true)
        return { ok: false, errors: { _form: "יש לאשר שהלקוח אישר את הפרטים המוצגים" } };
      const res = await saveRecord({
        service,
        entity: "Opportunity",
        id: opp.id,
        data: {
          assigned_lecturer_id: data.lecturerId,
          ...(opp.quoted_amount == null && noCharge ? { no_client_charge: true } : {}),
          client_details_confirmed_at: new Date().toISOString(),
          client_details_confirmed_by: context.user.id,
        },
        actor: { userId: context.user.id, isAdmin: true },
      });
      if (!res.ok) return res;
      record = res.record;
    }

    const [lecturer, account, contact, notices] = await Promise.all([
      E.Lecturer.get(data.lecturerId).catch(() => null),
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
      E.LecturerNotification.filter({ lecturer_id: data.lecturerId, opportunity_id: opp.id, kind: "lecture_assigned" }, { limit: 1 }),
    ]);
    const noticeSaved = (Array.isArray(notices) ? notices : notices?.items || []).length > 0;
    const when = record.confirmed_datetime || record.requested_date;
    const date = fmtDate(when);
    const time = fmtTime(record.confirmed_datetime) || record.requested_time || "";
    const location = record.confirmed_location || record.requested_location || "";
    const greet = contact?.full_name ? `שלום ${contact.full_name},` : "שלום,";

    return {
      ok: true,
      channels: {
        inApp: { status: noticeSaved ? "sent" : "failed" },
        whatsapp: { status: "not_connected", phone: lecturer?.phone || "" },
        lecturer: { name: lecturer?.full_name || "", email: lecturer?.email || "", phone: lecturer?.phone || "" },
        values: assignmentValuesOf(record, lecturer, account, contact).values,
        clientEmail: {
          status: "demo",
          to: contact?.email || account?.email || "",
          subject: `ההרצאה שלכם שובצה ותואמה${date ? ` · ${date}` : ""}`,
          body: [
            greet,
            `שמחים לעדכן שההרצאה${account?.account_name ? ` עבור ${account.account_name}` : ""} שובצה ותואמה`,
            `המרצה: ${lecturer?.full_name || ""}`,
            date && `מועד: ${date}${time ? ` בשעה ${time}` : ""}`,
            location && `מיקום: ${location}`,
            "נשמח לעמוד לשירותכם בכל שאלה",
            "צוות RESTART",
          ].filter(Boolean).join("\n"),
        },
      },
    };
  });