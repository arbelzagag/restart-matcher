// שיבוץ מרצה להזדמנות — כל הבדיקות בשרת, דרך שכבת השמירה. מחזיר גם את מצב ההודעות לכל ערוץ.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assignLecturerCore } from "@/lib/schema/assign-lecturer.server";

export const adminAssignLecturer = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    opportunityId: z.string().min(1).max(64),
    lecturerId: z.string().min(1).max(64),
    noCharge: z.boolean().optional(),
    clientApproved: z.boolean().optional(),
  }))
  .handler(async ({ data, context }) => assignLecturerCore(context, data));
