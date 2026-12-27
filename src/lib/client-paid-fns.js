// סימון ידני של ניר: הלקוח שילם (או ״סיום טיפול״ בהרצאה ללא חיוב), וביטול הסימון. לאדמין בלבד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { PAID, isClosedRecord, openPaymentStatus } from "@/lib/client-paid";

const fail = (message) => ({ ok: false, errors: { _form: message } });

// closed: true — הלקוח שילם והפנייה הושלמה · false — חזרה ללוח.
// restoreTo — ב״ביטול״ המיידי: הסטטוס שהיה לפני הסימון (למשל ״נשלחה חשבונית״), כדי שלא יאבד.
export const adminSetClientPaid = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    closed: z.boolean(),
    restoreTo: z.enum(["pending", "invoiced", "not_required"]).optional(),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const service = context.getBase44().asServiceRole;
    const E = service.entities.Opportunity;
    const opp = await E.get(data.id).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.sales_status !== "approved" || opp.operational_status !== "completed") return fail("אפשר לסמן תשלום רק אחרי שההרצאה התקיימה");
    const previous = opp.client_payment_status || null;
    // כבר במצב המבוקש (למשל לחיצה כפולה, או שמישהו אחר סימן) — אין מה לשמור.
    if (isClosedRecord(opp) === data.closed) return { ok: true, changed: false, previous };

    const next = data.closed ? PAID : data.restoreTo || openPaymentStatus(opp);
    const res = await saveRecord({
      service, entity: "Opportunity", id: opp.id, data: { client_payment_status: next }, actor: { userId: context.user.id, isAdmin: true },
    });
    if (!res.ok) return res;
    // Base44 עלול להתעלם בשקט מערך שלא נשמר — לכן קוראים שוב, ומדווחים הצלחה רק כשהסימון באמת שם.
    const saved = await E.get(opp.id).catch(() => null);
    if (saved?.client_payment_status !== next) return fail("הסימון לא נשמר במערכת. נסו שוב, ואם זה חוזר יש לעדכן את צוות הפיתוח");
    return { ok: true, changed: true, previous };
  });

// מתי סומן התשלום, מתוך יומן הפעילות (אין שדה תאריך נפרד). null — הרצאה פתוחה, או שאין רישום ביומן.
export const adminClientPaidAt = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    const opp = await E.Opportunity.get(data.id).catch(() => null);
    if (!opp || !isClosedRecord(opp)) return { at: null };
    const res = await E.ActivityLog.filter({ entity: "Opportunity", opportunity_id: opp.id }, { sort: "-created_date", limit: 200 });
    const rows = Array.isArray(res) ? res : res?.items || [];
    return { at: rows.find((r) => (r.fields || []).includes("client_payment_status"))?.created_date || null };
  });
