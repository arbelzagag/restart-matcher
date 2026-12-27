// שיבוץ מרצה להזדמנות — כל הבדיקות בשרת, דרך שכבת השמירה. מחזיר גם את מצב ההודעות לכל ערוץ.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assignLecturerCore } from "@/lib/schema/assign-lecturer.server";

// נשמר לייצוא — בדיקות ורכיבים מייבאים מכאן.
export { lecturerFeeFor } from "@/lib/payment-split";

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
  .handler(async ({ data, context }) => assignLecturerCore(context, data));
