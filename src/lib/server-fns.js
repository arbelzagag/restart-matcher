import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

// שמירת פרטי המרצה ברשומת ה-Lecturer המרכזית.
// המרצה יכול לעדכן רק את הרשומה שלו (מזוהה לפי user_id) — לא רשומות של אחרים.
export const saveMyLecturerProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().trim().min(1).max(120),
      phone: z.string().trim().max(40),
      email: z.string().trim().max(160),
      source_key: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const rows = await service.entities.Lecturer.filter({ user_id: context.user.id });
    const existing = Array.isArray(rows) ? rows[0] : rows?.items?.[0];

    const patch = {
      full_name: data.full_name,
      phone: data.phone,
      email: data.email,
      user_id: context.user.id,
    };

    const saved = existing
      ? await service.entities.Lecturer.update(existing.id, patch)
      : await service.entities.Lecturer.create({ ...patch, source_key: data.source_key });

    return {
      id: saved.id,
      full_name: saved.full_name || "",
      phone: saved.phone || "",
      email: saved.email || "",
    };
  });