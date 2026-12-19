// פניות מרצה לצוות — כרגע הצעת שינוי ערכים. המרצה מציע, המנהל מאשר או דוחה; רק אישור משנה את הערכים בפועל.
//
// מבנה והשפעות (חשוב למי שמשנה את הקוד):
// - הטבלה LecturerRequest (base44/entities/LecturerRequest.jsonc) עצמאית: לא משנה טבלאות אחרות ואף קוד קיים לא תלוי בה.
//   RLS: קריאה למנהל בלבד, אין יצירה/עדכון/מחיקה ישירים — כל כתיבה עוברת כאן, אחרי requireUser ובדיקת בעלות/תפקיד.
// - הפעולה היחידה שמשנה נתונים אחרים: אישור מנהל (adminDecideLecturerRequest) → applyLecturerValues → LecturerTopic,
//   אותה פעולה כמו עריכה ישירה של המנהל (lecturer-values-fns.js). דחייה לא משנה דבר מלבד סטטוס הבקשה.
// - הצעה ממתינה אחת לכל מרצה: הצעה חדשה מעדכנת את הממתינה במקום ליצור עוד אחת.
// - קריאות הקריאה (מונה בתפריט, סדר המאגר, תיבת האישור) נכשלות בשקט אם הטבלה לא קיימת — המסכים ממשיכים לעבוד.
// - מחיקת מרצה מוחקת גם את בקשותיו (CASCADE ב-src/lib/schema/specs.js) — ראו ההערה שם לגבי טבלה שטרם נוצרה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { applyLecturerValues } from "@/lib/lecturer-values.server";
import { MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";

const VALUES_CHANGE = "values_change";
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

const latestValuesRequest = async (service, lecturerId) =>
  items(await service.entities.LecturerRequest.filter({ lecturer_id: lecturerId, request_type: VALUES_CHANGE }, { sort: "-created_date", limit: 1 }))[0] || null;

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// ---- המרצה ----

// הערכים של המרצה המחובר, כל הערכים לבחירה, וההצעה האחרונה שלו (אם יש).
export const getMyValuesRequest = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return null;
    const service = context.getBase44().asServiceRole;
    // ההצעה האחרונה לא חוסמת את התצוגה: אם הקריאה שלה נכשלת, המרצה עדיין רואה את הערכים ואת העיפרון.
    const [values, selected, request] = await Promise.all([
      valueCatalog(service),
      activeValueIds(service, me.id),
      latestValuesRequest(service, me.id).catch((e) => { console.error("LecturerRequest lookup failed", e?.message); return null; }),
    ]);
    return {
      values,
      selected,
      request: request && { id: request.id, status: request.request_status, value_ids: request.value_ids || [], decided_at: request.decided_at || null },
    };
  });

// הצעת שינוי ערכים — עד 3. הצעה ממתינה קודמת מתעדכנת במקום ליצור חדשה.
export const proposeMyValues = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ value_ids: z.array(Id).min(1).max(MAX_LECTURER_VALUES) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return { ok: false, errors: { _form: "לא נמצא פרופיל מרצה למשתמש הזה" } };
    const service = context.getBase44().asServiceRole;
    const valueIds = [...new Set(data.value_ids)];
    const [catalog, current, latest] = await Promise.all([valueCatalog(service), activeValueIds(service, me.id), latestValuesRequest(service, me.id)]);
    if (!valueIds.every((id) => catalog.some((v) => v.id === id))) return { ok: false, errors: { _form: "אחד הערכים שנבחרו לא קיים" } };
    if (sameSet(valueIds, current)) return { ok: false, errors: { _form: "הערכים שבחרת זהים לערכים הנוכחיים" } };

    const actor = { userId: context.user.id, lecturerId: me.id };
    if (latest?.request_status === "pending") {
      return saveRecord({ service, entity: "LecturerRequest", id: latest.id, data: { value_ids: valueIds }, actor });
    }
    return saveRecord({
      service,
      entity: "LecturerRequest",
      data: { lecturer_id: me.id, request_type: VALUES_CHANGE, value_ids: valueIds, request_status: "pending" },
      actor,
    });
  });

// ---- המנהל ----

// מזהי המרצים שיש להם הצעה ממתינה — למונה בתפריט ולסדר במאגר.
export const adminPendingLecturerRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = requireAdmin(context);
    const rows = items(await service.entities.LecturerRequest.filter({ request_status: "pending" }, { limit: 500 }));
    return [...new Set(rows.map((r) => r.lecturer_id))];
  });

// ההצעה הממתינה של מרצה מסוים, עם שמות הערכים הנוכחיים והמוצעים.
export const adminLoadLecturerRequest = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturer_id: Id }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const request = items(
      await service.entities.LecturerRequest.filter({ lecturer_id: data.lecturer_id, request_type: VALUES_CHANGE, request_status: "pending" }, { sort: "-created_date", limit: 1 })
    )[0];
    if (!request) return null;
    const [catalog, current] = await Promise.all([valueCatalog(service), activeValueIds(service, data.lecturer_id)]);
    const nameOf = (id) => catalog.find((v) => v.id === id)?.name;
    return {
      id: request.id,
      created_date: request.created_date,
      current: current.map(nameOf).filter(Boolean),
      proposed: (request.value_ids || []).map(nameOf).filter(Boolean),
    };
  });

// אישור או דחייה. אישור מחיל את הערכים המוצעים דרך אותה פעולה של עריכה ישירה.
export const adminDecideLecturerRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ request_id: Id, decision: z.enum(["approved", "rejected"]) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const request = await service.entities.LecturerRequest.get(data.request_id);
    if (!request) return { ok: false, errors: { _form: "הבקשה לא נמצאה" } };
    if (request.request_status !== "pending") return { ok: false, errors: { _form: "הבקשה כבר טופלה" } };
    const actor = { userId: context.user.id, isAdmin: true };

    if (data.decision === "approved") {
      const valueIds = (request.value_ids || []).slice(0, MAX_LECTURER_VALUES);
      const res = await applyLecturerValues({ service, lecturerId: request.lecturer_id, valueIds, actor });
      if (!res.ok) return res;
    }
    return saveRecord({
      service,
      entity: "LecturerRequest",
      id: request.id,
      data: { request_status: data.decision, decided_at: new Date().toISOString(), decided_by_id: context.user.id },
      actor,
    });
  });
