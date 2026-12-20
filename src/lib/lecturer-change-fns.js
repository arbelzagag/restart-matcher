// שינויים שמרצה עושה בעצמו בפרופיל — נכנסים לתוקף מיד, והצוות מקבל התראה (badge) בלי צורך לאשר.
// הרישום עצמו: src/lib/lecturer-change.server.js · השדות והתוויות: src/lib/lecturer-change-fields.js.
//
// המרצה: getMyValues / setMyValues — בחירת עד 3 ערכים, נשמרת ישירות (אותה פעולה כמו עריכת המנהל).
// המנהל: adminChangedLecturers (מונה בתפריט + סדר ותווית במאגר), adminLoadLecturerChange (תיבת "המרצה עדכן פרטים"
// בעמוד המרצה), adminMarkLecturerChangeSeen (הכניסה לעמוד המרצה מורידה את ההתראה).
// טבלת LecturerChange: קריאה למנהל בלבד, אין כתיבה ישירה מהדפדפן — כל כתיבה כאן, אחרי requireUser ובדיקת בעלות/תפקיד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { applyLecturerValues } from "@/lib/lecturer-values.server";
import { recordLecturerChange, parsePreviousValues } from "@/lib/lecturer-change.server";
import { PAYMENT_FIELDS, VALUES_FIELD } from "@/lib/lecturer-change-fields";
import { MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";

// אחרי שמנהל צפה בשינויים, התיבה בעמוד המרצה נשארת עוד 7 ימים — כדי שאפשר יהיה לחזור ולראות מה השתנה.
const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

const Id = z.string().min(1).max(64);
const items = (rows) => (Array.isArray(rows) ? rows : rows?.items || []);

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

async function valueCatalog(service) {
  const rows = items(await service.entities.Value.filter({}, { sort: "value_name", limit: 500 }));
  return rows.map((v) => ({ id: v.id, name: v.value_name }));
}

async function activeValueIds(service, lecturerId) {
  const links = items(await service.entities.LecturerTopic.filter({ lecturer_id: lecturerId, is_active: true }, { limit: 50 }));
  return links.map((l) => l.value_id);
}

// ---- המרצה ----

// כל הערכים לבחירה + הערכים הנוכחיים של המרצה המחובר.
export const getMyValues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return null;
    const service = context.getBase44().asServiceRole;
    const [values, selected] = await Promise.all([valueCatalog(service), activeValueIds(service, me.id)]);
    return { values, selected };
  });

// שמירת עד 3 ערכים על ידי המרצה — נכנס לתוקף מיד, ונרשם להתראה לצוות.
export const setMyValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ value_ids: z.array(Id).min(1).max(MAX_LECTURER_VALUES) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return { ok: false, errors: { _form: "לא נמצא פרופיל מרצה למשתמש הזה" } };
    const service = context.getBase44().asServiceRole;
    const valueIds = [...new Set(data.value_ids)];
    const [catalog, current] = await Promise.all([valueCatalog(service), activeValueIds(service, me.id)]);
    if (!valueIds.every((id) => catalog.some((v) => v.id === id))) return { ok: false, errors: { _form: "אחד הערכים שנבחרו לא קיים" } };

    const actor = { userId: context.user.id, lecturerId: me.id };
    const res = await applyLecturerValues({ service, lecturerId: me.id, valueIds, actor });
    if (!res.ok) return res;
    await recordLecturerChange({ service, lecturerId: me.id, before: { [VALUES_FIELD]: current }, after: { [VALUES_FIELD]: valueIds }, actor });
    return { ok: true, selected: valueIds };
  });

// ---- המנהל ----

// מזהי המרצים שיש להם שינוי שעוד לא נצפה — למונה בתפריט ולסדר ולתווית במאגר. אין שינויים → רשימה ריקה → אין badge.
export const adminChangedLecturers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = requireAdmin(context);
    const rows = items(await service.entities.LecturerChange.filter({ seen_at: { $exists: false } }, { limit: 500 }));
    return [...new Set(rows.filter((r) => r.changed_fields?.length).map((r) => r.lecturer_id))];
  });

// השינוי האחרון של מרצה: פתוח (לא נצפה), או שנצפה ב-7 הימים האחרונים. לכל שדה — מה היה ומה עכשיו.
// פרטי תשלום: רק שם השדה. ערכים: שמות הערכים (לא מזהים).
export const adminLoadLecturerChange = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: Id }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const change = items(await service.entities.LecturerChange.filter({ lecturer_id: data.lecturer_id }, { sort: "-created_date", limit: 1 }))[0];
    if (!change?.changed_fields?.length) return null;
    if (change.seen_at && Date.now() - Date.parse(change.seen_at) > RECENT_MS) return null;

    const fields = change.changed_fields;
    const previous = parsePreviousValues(change.previous_values);
    const hasValues = fields.includes(VALUES_FIELD);
    const [lecturer, catalog, currentIds] = await Promise.all([
      service.entities.Lecturer.get(data.lecturer_id),
      hasValues ? valueCatalog(service) : [],
      hasValues ? activeValueIds(service, data.lecturer_id) : [],
    ]);
    const names = (ids) => (ids || []).map((id) => catalog.find((v) => v.id === id)?.name).filter(Boolean);

    return {
      id: change.id,
      seen_at: change.seen_at || null,
      last_changed_at: change.last_changed_at || change.updated_date || change.created_date,
      items: fields.map((field) => {
        if (PAYMENT_FIELDS.includes(field)) return { field };
        if (field === VALUES_FIELD) return { field, from: names(previous[field]), to: names(currentIds) };
        return { field, from: previous[field] ?? null, to: lecturer?.[field] ?? null };
      }),
    };
  });

// מנהל נכנס לעמוד המרצה — השינויים הפתוחים מסומנים כנצפו, וההתראה יורדת (לכל המנהלים).
export const adminMarkLecturerChangeSeen = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: Id }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const open = items(await service.entities.LecturerChange.filter({ lecturer_id: data.lecturer_id, seen_at: { $exists: false } }, { limit: 20 }));
    const actor = { userId: context.user.id, isAdmin: true };
    const seen = { seen_at: new Date().toISOString(), seen_by_id: context.user.id };
    for (const row of open) {
      const res = await saveRecord({ service, entity: "LecturerChange", id: row.id, data: seen, actor });
      if (!res.ok) return res;
    }
    return { ok: true };
  });
