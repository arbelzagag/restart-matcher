// תגיות הערכים של מרצה — עריכה ישירה של המנהל (ניר). המרצה משנה את הערכים שלו בעצמו דרך setMyValues
// (src/lib/lecturer-change-fns.js) — בלי אישור, והצוות מקבל על כך התראה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { applyLecturerValues, valueCatalog, activeValueIds, pickableValues } from "@/lib/lecturer-values.server";

export const MAX_LECTURER_VALUES = 5;

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

// כל הערכים לבחירה + הערכים הפעילים של המרצה.
export const adminLoadLecturerValues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const [catalog, selected] = await Promise.all([valueCatalog(service), activeValueIds(service, data.lecturer_id)]);
    return { values: pickableValues(catalog, selected), selected };
  });

// שמירת עד 5 ערכים: מכבה את מה שהוסר, מפעיל/יוצר את מה שנבחר.
export const adminSetLecturerValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    lecturer_id: z.string().min(1).max(64),
    value_ids: z.array(z.string().min(1).max(64)).max(MAX_LECTURER_VALUES),
  }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    return applyLecturerValues({ service, lecturerId: data.lecturer_id, valueIds: data.value_ids, actor: { userId: context.user.id, isAdmin: true } });
  });
