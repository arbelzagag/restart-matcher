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

// מעדכן את רשומת המרצה של המשתמש המחובר, ויוצר אותה אם עוד אין.
async function upsertMyLecturer(context, patch, sourceKey) {
  const service = context.getBase44().asServiceRole;
  const rows = await service.entities.Lecturer.filter({ user_id: context.user.id });
  const existing = Array.isArray(rows) ? rows[0] : rows?.items?.[0];
  const base = { ...patch, user_id: context.user.id };

  if (existing) return service.entities.Lecturer.update(existing.id, base);

  return service.entities.Lecturer.create({
    full_name: context.user.full_name || context.user.email || "מרצה",
    source_key: sourceKey,
    ...base,
  });
}

// פרטים מקצועיים — מה עוזר לשבץ את המרצה בהרצאה מתאימה.
export const saveMyLecturerProfessional = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      bio: z.string().trim().max(600),
      lecture_modes: z.array(z.string().trim().max(30)).max(5),
      regions: z.array(z.string().trim().max(40)).max(15),
      languages: z.array(z.string().trim().max(30)).max(10),
      duration_minutes: z.number().int().min(15).max(240).nullable(),
      source_key: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const saved = await upsertMyLecturer(context, {
      bio: data.bio,
      lecture_modes: data.lecture_modes,
      regions: data.regions,
      languages: data.languages,
      duration_minutes: data.duration_minutes,
    }, data.source_key);

    return {
      bio: saved.bio || "",
      lecture_modes: saved.lecture_modes || [],
      regions: saved.regions || [],
      languages: saved.languages || [],
      duration_minutes: saved.duration_minutes ?? null,
    };
  });

// פרטי תשלום — נשמרים על אותה רשומה, ומוצגים רק בלשונית הייעודית.
export const saveMyLecturerPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      account_holder: z.string().trim().max(120),
      bank_name: z.string().trim().max(60),
      bank_branch: z.string().trim().max(20),
      bank_account_number: z.string().trim().max(30),
      invoice_type: z.string().trim().max(30),
      invoice_name: z.string().trim().max(120),
      business_id: z.string().trim().max(20),
      source_key: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const saved = await upsertMyLecturer(context, {
      account_holder: data.account_holder,
      bank_name: data.bank_name,
      bank_branch: data.bank_branch,
      bank_account_number: data.bank_account_number,
      invoice_type: data.invoice_type,
      invoice_name: data.invoice_name,
      business_id: data.business_id,
    }, data.source_key);

    return {
      account_holder: saved.account_holder || "",
      bank_name: saved.bank_name || "",
      bank_branch: saved.bank_branch || "",
      bank_account_number: saved.bank_account_number || "",
      invoice_type: saved.invoice_type || "",
      invoice_name: saved.invoice_name || "",
      business_id: saved.business_id || "",
    };
  });