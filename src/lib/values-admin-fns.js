// מסך ״ערכים ונושאים״ בהגדרות — פונקציות השרת. מנהלים בלבד. הלוגיקה: values-admin.server.js.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { valueCatalog } from "@/lib/lecturer-values.server";
import { loadValuesAdmin, createValue, renameValue, setValueHidden, setValueLecturers, mergeValues, undoValueChange } from "@/lib/values-admin.server";

export const MAX_VALUE_NAME = 60;
const Id = z.string().min(1).max(64);
const Name = z.string().trim().min(1, "צריך לכתוב שם").max(MAX_VALUE_NAME);
const Lecturers = z.array(Id).max(300);

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

// אחרי כל שינוי חוזר גם המצב המעודכן, כדי שהמסך יציג תמיד מה שבאמת שמור.
async function withState(context, run) {
  const service = adminService(context);
  const res = await run(service, context.user);
  return { ...res, state: await loadValuesAdmin(service).catch(() => null) };
}

export const adminLoadValues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => loadValuesAdmin(adminService(context)));

// שמות כל הערכים, כולל מוסתרים — כדי שתיק פנייה ישן יציג את השם ולא ״ערך״.
export const adminValueNames = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => (await valueCatalog(adminService(context))).map(({ id, name }) => ({ id, name })));

export const adminCreateValue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ name: Name, type: z.enum(["value", "topic"]), lecturerIds: Lecturers }))
  .handler(async ({ data, context }) => withState(context, (service, user) => createValue(service, data, user)));

export const adminRenameValue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, name: Name }))
  .handler(async ({ data, context }) => withState(context, (service, user) => renameValue(service, data, user)));

export const adminHideValue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, hidden: z.boolean() }))
  .handler(async ({ data, context }) => withState(context, (service, user) => setValueHidden(service, data, user)));

export const adminSetValueLecturers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: Id, lecturerIds: Lecturers }))
  .handler(async ({ data, context }) => withState(context, (service, user) => setValueLecturers(service, data, user)));

export const adminMergeValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fromId: Id, intoId: Id }))
  .handler(async ({ data, context }) => withState(context, (service, user) => mergeValues(service, data, user)));

export const adminUndoValueChange = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ changeId: Id }))
  .handler(async ({ data, context }) => withState(context, (service, user) => undoValueChange(service, data, user)));
