// שדות נוספים בכרטיס המרצה — פונקציות השרת. אדמין בלבד, חוץ משתי הפונקציות של המרצה בסוף. הלוגיקה: custom-fields.server.js.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { FIELD_TYPES, LECTURER_SECTIONS, MAX_LABEL, MAX_OPTIONS } from "@/lib/custom-fields";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { recordLecturerChange } from "@/lib/lecturer-change.server";
import { customKey } from "@/lib/lecturer-change-fields";
import { loadLecturerFields, loadSharedFields, createLecturerField, updateLecturerField, saveLecturerFieldValue } from "@/lib/custom-fields.server";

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
  .validator(z.object({ section: z.enum(LECTURER_SECTIONS), recordId: Id, forAll: z.boolean(), shared: z.boolean().optional(), label: Label, type: z.enum(FIELD_TYPES.map((t) => t.value)), options: Options.optional() }))
  .handler(async ({ data, context }) => createLecturerField(adminService(context), data, context.user));

export const adminUpdateLecturerField = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, label: Label.optional(), options: Options.optional(), hidden: z.boolean().optional(), forAll: z.literal(true).optional(), shared: z.boolean().optional() }))
  .handler(async ({ data, context }) => updateLecturerField(adminService(context), data, context.user));

export const adminSaveLecturerFieldValue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fieldId: Id, recordId: Id, value: z.string().max(5000) }))
  .handler(async ({ data, context }) => saveLecturerFieldValue(adminService(context), data));

// המרצה המחובר: השדות שסומנו שגם המרצה רואה, עם הערכים שלו בלבד. המרצה נקבע לפי החיבור ולא לפי בקשה.
export const getMySharedFields = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    return me ? loadSharedFields(context.getBase44().asServiceRole, me.id) : [];
  });

// המרצה ממלא שדה שלו. נכנס לתוקף מיד, והצוות רואה את זה ב״עדכונים מהמרצה״ כמו כל שינוי אחר שלו.
export const saveMySharedField = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fieldId: Id, value: z.string().max(5000) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return { ok: false, errors: { _form: "לא נמצא פרופיל מרצה למשתמש הזה" } };
    const service = context.getBase44().asServiceRole;
    const res = await saveLecturerFieldValue(service, { ...data, recordId: me.id, byLecturer: true });
    if (!res.ok) return res;
    const key = customKey(data.fieldId);
    await recordLecturerChange({ service, lecturerId: me.id, before: { [key]: res.before }, after: { [key]: res.value }, actor: { userId: context.user.id, lecturerId: me.id } });
    return { ok: true, value: res.value };
  });
