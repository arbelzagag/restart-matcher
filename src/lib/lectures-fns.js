// פונקציות שרת ל״לוח הרצאות״ — לאדמין בלבד, קריאה בלבד.
// כמו כל פונקציית שרת, אלה נקודות קצה ציבוריות: requireUser + בדיקת תפקיד אדמין, וכל קלט מאומת ומוגבל.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { lecturesInRange, lecturesPage } from "@/lib/lectures.server";

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const ids = z.array(z.string().min(1).max(64)).max(200);
const LOSS = ["ordered_internally", "stopped_responding", "budget", "mismatch", "alternative_content", "bureaucracy", "internal_gap_restart"];

// יומן — טווח של רשת חודש אחת (עד 45 ימים), כדי שבקשה אחת לא תטען את כל המאגר.
export const adminLecturesRange = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({ from: day, to: day, lecturerIds: ids.default([]) })
      .refine((d) => d.from <= d.to && (Date.parse(d.to) - Date.parse(d.from)) / 864e5 <= 45, "טווח לא תקין")
  )
  .handler(async ({ data, context }) => lecturesInRange(requireAdmin(context), data));

// ארכיון — עמוד אחד לפי המסננים.
export const adminLecturesArchive = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      page: z.number().int().min(1).max(10000),
      pageSize: z.number().int().min(10).max(50),
      kinds: z.array(z.enum(["planned", "held", "cancelled"])).min(1).max(3),
      lecturerIds: ids.default([]),
      from: day.optional(),
      to: day.optional(),
      format: z.enum(["all", "physical", "virtual"]).default("all"),
      reasons: z.array(z.enum(LOSS)).max(LOSS.length).default([]),
      q: z.string().max(100).default(""),
      sort: z.enum(["desc", "asc"]).default("desc"),
    })
  )
  .handler(async ({ data, context }) => lecturesPage(requireAdmin(context), data));
