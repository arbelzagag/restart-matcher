// שדות נוספים בכרטיס המרצה — פונקציות השרת. אדמין בלבד. הלוגיקה: custom-fields.server.js.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { FIELD_TYPES, LECTURER_SECTIONS, MAX_LABEL, MAX_OPTIONS } from "@/lib/custom-fields";
import { loadLecturerFields, createLecturerField, updateLecturerField, saveLecturerFieldValue } from "@/lib/custom-fields.server";

const Id = z.string().min(1).max(64);
const Label = z.string().max(MAX_LABEL);
const Options = z.array(z.string().max(MAX_LABEL)).max(MAX_OPTIONS);

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

export const adminLoadLecturerFields = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturerId: Id }))
  .handler(async ({ data, context }) => loadLecturerFields(adminService(context), data.lecturerId));

export const adminCreateLecturerField = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ section: z.enum(LECTURER_SECTIONS), recordId: Id, forAll: z.boolean(), label: Label, type: z.enum(FIELD_TYPES.map((t) => t.value)), options: Options.optional() }))
  .handler(async ({ data, context }) => createLecturerField(adminService(context), data, context.user));

export const adminUpdateLecturerField = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, label: Label.optional(), options: Options.optional(), hidden: z.boolean().optional(), forAll: z.literal(true).optional() }))
  .handler(async ({ data, context }) => updateLecturerField(adminService(context), data, context.user));

export const adminSaveLecturerFieldValue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fieldId: Id, recordId: Id, value: z.string().max(5000) }))
  .handler(async ({ data, context }) => saveLecturerFieldValue(adminService(context), data));
