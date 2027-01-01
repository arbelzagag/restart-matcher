// שינויים שמרצה עושה בעצמו בפרופיל — נכנסים לתוקף מיד, והצוות מקבל התראה (badge) בלי צורך לאשר.
// הרישום עצמו: src/lib/lecturer-change.server.js · השדות והתוויות: src/lib/lecturer-change-fields.js.
//
// המרצה: getMyValues / setMyValues — בחירת עד 5 ערכים, נשמרת ישירות (אותה פעולה כמו עריכת המנהל).
// המנהל: adminChangedLecturers (מונה בתפריט + סדר ותווית במאגר), adminLoadLecturerChange (תיבת "עדכונים מהמרצה"
// בעמוד המרצה), adminMarkLecturerChangeSeen (הכניסה לעמוד המרצה מורידה את ההתראה).
// טבלת LecturerChange: קריאה למנהל בלבד, אין כתיבה ישירה מהדפדפן — כל כתיבה כאן, אחרי requireUser ובדיקת בעלות/תפקיד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { applyLecturerValues, valueCatalog, activeValueIds, pickableValues } from "@/lib/lecturer-values.server";
import { recordLecturerChange, changedLecturerIds, loadChangeSummary, markChangesSeen } from "@/lib/lecturer-change.server";
import { loadLecturerFields } from "@/lib/custom-fields.server";
import { VALUES_FIELD } from "@/lib/lecturer-change-fields";
import { MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";

const Id = z.string().min(1).max(64);

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

// ---- המרצה ----

// כל הערכים לבחירה + הערכים הנוכחיים של המרצה המחובר.
export const getMyValues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return null;
    const service = context.getBase44().asServiceRole;
    const [catalog, selected] = await Promise.all([valueCatalog(service), activeValueIds(service, me.id)]);
    return { values: pickableValues(catalog, selected), selected };
  });

// שמירת עד 5 ערכים על ידי המרצה — נכנס לתוקף מיד, ונרשם להתראה לצוות.
export const setMyValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ value_ids: z.array(Id).min(1).max(MAX_LECTURER_VALUES) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return { ok: false, errors: { _form: "לא נמצא פרופיל מרצה למשתמש הזה" } };
    const service = context.getBase44().asServiceRole;
    const valueIds = [...new Set(data.value_ids)];
    const [catalog, current] = await Promise.all([valueCatalog(service), activeValueIds(service, me.id)]);
    if (!valueIds.every((id) => pickableValues(catalog, current).some((v) => v.id === id))) return { ok: false, errors: { _form: "אחד הערכים שנבחרו לא קיים" } };

    const actor = { userId: context.user.id, lecturerId: me.id };
    const res = await applyLecturerValues({ service, lecturerId: me.id, valueIds, actor });
    if (!res.ok) return res;
    await recordLecturerChange({ service, lecturerId: me.id, before: { [VALUES_FIELD]: current }, after: { [VALUES_FIELD]: valueIds }, actor });
    return { ok: true, selected: valueIds };
  });

// ---- המנהל ---- (הלוגיקה עצמה ב-src/lib/lecturer-change.server.js)

// מזהי המרצים שיש להם שינוי שעוד לא נצפה — למונה בתפריט ולסדר ולתווית במאגר.
export const adminChangedLecturers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => changedLecturerIds(requireAdmin(context)));

// סך השינויים של מרצה כשינוי אחד מאוחד — לתיבת "עדכונים מהמרצה" בעמוד המרצה.
export const adminLoadLecturerChange = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: Id }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    return loadChangeSummary(service, data.lecturer_id, async ({ needValues, needCustom }) => {
      const [lecturer, catalog, valueIds, custom] = await Promise.all([
        service.entities.Lecturer.get(data.lecturer_id),
        needValues ? valueCatalog(service) : [],
        needValues ? activeValueIds(service, data.lecturer_id) : [],
        needCustom ? loadLecturerFields(service, data.lecturer_id) : null,
      ]);
      return { lecturer, catalog, valueIds, custom };
    });
  });

// מנהל נכנס לעמוד המרצה — השינויים הפתוחים מסומנים כנצפו, וההתראה יורדת (לכל המנהלים).
export const adminMarkLecturerChangeSeen = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: Id }))
  .handler(async ({ data, context }) =>
    markChangesSeen({ service: requireAdmin(context), lecturerId: data.lecturer_id, userId: context.user.id }));
