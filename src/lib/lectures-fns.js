// פונקציות שרת למסך ״הרצאות״ — לאדמין בלבד. יומן ורשימות: קריאה בלבד; שחזור הרצאה שבוטלה: כתיבה.
// כמו כל פונקציית שרת, אלה נקודות קצה ציבוריות: requireUser + בדיקת תפקיד אדמין, וכל קלט מאומת ומוגבל.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { lectureCounts, lecturesInRange, lecturesPage } from "@/lib/lectures.server";
import { CLOSE_GROUPS, LOSS_REASONS } from "@/lib/close-reasons";
import { restoreLecture, restorePreview } from "@/lib/lecture-restore.server";

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const ids = z.array(z.string().min(1).max(64)).max(200);

// יומן — טווח של רשת חודש אחת (עד 45 ימים), כדי שבקשה אחת לא תטען את כל המאגר.
export const adminLecturesRange = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z
      .object({ from: day, to: day, lecturerIds: ids.default([]) })
      .refine((d) => d.from <= d.to && (Date.parse(d.to) - Date.parse(d.from)) / 864e5 <= 45, "טווח לא תקין")
  )
  .handler(async ({ data, context }) => lecturesInRange(requireAdmin(context), data));

// המונים שעל הלשוניות.
export const adminLecturesCounts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => lectureCounts(requireAdmin(context)));

// ״התקיימו״ / ״לא יצאו לפועל״ — עמוד אחד לפי המסננים.
export const adminLecturesArchive = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      page: z.number().int().min(1).max(10000),
      pageSize: z.number().int().min(10).max(50),
      tab: z.enum(["held", "fallen"]),
      lecturerIds: ids.default([]),
      from: day.optional(),
      to: day.optional(),
      format: z.enum(["all", "physical", "virtual"]).default("all"),
      // רק ב״לא יצאו לפועל״: קבוצת סיבות (close-reasons.js), או סיבה אחת.
      group: z.enum(["all", ...CLOSE_GROUPS.map((g) => g.key)]).default("all"),
      reason: z.enum(["all", ...LOSS_REASONS]).default("all"),
      q: z.string().max(100).default(""),
      sort: z.enum(["desc", "asc"]).default("desc"),
      // רק ב״התקיימו״ — ״הושלמו״: הרצאות שהלקוח שילם עליהן / שהטיפול בהן הסתיים.
      completed: z.boolean().default(false),
    })
  )
  .handler(async ({ data, context }) => lecturesPage(requireAdmin(context), data));

// שחזור הרצאה שבוטלה או פנייה ש״לא יצאה לפועל״ (ארכיון / דף הפנייה) — חזרה ל״בירור וסגירת פרטים״.
// פירוט: lecture-restore.server.js.
const id = z.string().min(1).max(64);
const text = (n) => z.string().max(n);

// מה שמסך השחזור מציג וממלא מראש.
export const adminRestorePreview = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id }))
  .handler(async ({ data, context }) => restorePreview(requireAdmin(context), data.id));

// השחזור עצמו, עם הפרטים שהמנהל עבר עליהם במסך. אותן מגבלות אורך כמו בשמירת דף הפנייה.
export const adminRestoreLecture = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id,
      fields: z
        .object({
          date: text(10), time: text(5), format: z.enum(["", "physical", "virtual"]), location: text(300),
          participants: text(60), audience: text(2000), fee: text(12),
        })
        .partial()
        .default({}),
      note: z.string().max(1000).default(""),
    })
  )
  .handler(async ({ data, context }) => restoreLecture(requireAdmin(context), data, context.user));