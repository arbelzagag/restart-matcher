import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { loadFormConfig, createInquiry, loadFormLecturers, loadFormValues } from "@/lib/contact-form.server";
import { validateAnswers, FIELD_TYPES, MAPS_TO } from "@/lib/contact-form-defaults";
import { autocompleteAddress } from "@/lib/places.server";

const publicView = (c) => ({
  title: c.title, description: c.description || "", submit_label: c.submit_label, success_message: c.success_message,
  fields: c.fields.map(({ id, label, type, required, options, maps_to }) => ({ id, label, type, required: !!required, options: options || [], maps_to: maps_to || "" })),
});

// הטופס כפי שמוצג לציבור — ללא התחברות.
// כולל את רשימת המרצים הזמינים לבחירה (שם ומזהה בלבד) — מתוך מאגר המרצים.
export const getContactForm = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const service = context.getBase44().asServiceRole;
  const config = publicView(await loadFormConfig(service));
  const [lecturers, values] = await Promise.all([loadFormLecturers(service), loadFormValues(service)]);
  return { ...config, lecturers, values };
});

// שליחת הטופס הציבורי — בודק מול ההגדרות השמורות ויוצר פנייה חדשה.
export const submitContactForm = createServerFn({ method: "POST" })
  .validator(z.object({ answers: z.record(z.string().max(40), z.union([z.string().max(2000), z.array(z.string().max(64)).max(5)])) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const config = await loadFormConfig(service);
    const has = (type) => config.fields.some((f) => f.type === type);
    const [lecturers, values] = await Promise.all([
      has("lecturer") ? loadFormLecturers(service) : [],
      has("values") ? loadFormValues(service) : [],
    ]);
    const errors = validateAnswers(config.fields, data.answers, lecturers, values);
    if (Object.keys(errors).length) return { ok: false, errors };
    return createInquiry(service, config.fields, data.answers, lecturers, values);
  });

// הצעות כתובת לשדה המיקום בטופס הציבורי — קלט מוגבל, בישראל ובעברית בלבד.
export const suggestAddresses = createServerFn({ method: "POST" })
  .validator(z.object({ input: z.string().trim().min(2).max(120) }))
  .handler(async ({ data }) => {
    const res = await autocompleteAddress(data.input).catch(() => ({ ok: false, suggestions: [] }));
    return { suggestions: res.suggestions.slice(0, 5) };
  });

const Field = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(120),
  type: z.enum(FIELD_TYPES.map((t) => t.value)),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(80)).max(30),
  maps_to: z.enum(MAPS_TO.map((m) => m.value)),
});

// שמירת הגדרות הטופס — למנהל בלבד.
export const saveContactForm = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(600),
    submit_label: z.string().trim().min(1).max(60),
    success_message: z.string().trim().min(1).max(300),
    fields: z.array(Field).min(1).max(40),
  }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const selects = data.fields.filter((f) => (f.type === "select" || f.type === "radio") && !f.options.length);
    if (selects.length) return { ok: false, error: `לשדה "${selects[0].label}" חסרות אפשרויות בחירה` };
    if (new Set(data.fields.map((f) => f.id)).size !== data.fields.length) return { ok: false, error: "יש שדות כפולים בטופס" };
    const mapLabel = (value) => MAPS_TO.find((m) => m.value === value)?.label || value;
    const seen = new Set();
    for (const field of data.fields) {
      if (!field.maps_to) continue;
      if (seen.has(field.maps_to)) return { ok: false, error: `שני שדות ממופים אל ${mapLabel(field.maps_to)}` };
      seen.add(field.maps_to);
    }
    const requiredMaps = [["full_name", "שם איש הקשר"], ["email", "אימייל"], ["phone", "טלפון"]];
    const missingMaps = requiredMaps.filter(([key]) => !data.fields.some((field) => field.maps_to === key));
    if (missingMaps.length) return { ok: false, error: `חסר שדה שממופה אל: ${missingMaps.map(([, label]) => label).join(", ")}` };
    const service = context.getBase44().asServiceRole;
    const rows = await service.entities.ContactFormConfig.list("-updated_date", 1);
    const [row] = Array.isArray(rows) ? rows : rows?.items || [];
    if (row) await service.entities.ContactFormConfig.update(row.id, data);
    else await service.entities.ContactFormConfig.create(data);
    return { ok: true };
  });