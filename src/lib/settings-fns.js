// מסך ״הגדרות״: מפתח התשלומים, תבניות ההודעות ורשימות הסיבות לדוחות. קריאה ושמירה — מנהלים בלבד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { SPLIT_TIERS, MAX_TIERS, tiersError, tiersFromStored, tiersToStored } from "@/lib/payment-split";
import { TEMPLATE_KEYS, TEMPLATES, templateOf } from "@/lib/message-templates";
import { REASON_KINDS, sanitizeReasons } from "@/lib/answer-reasons";
import { loadReasons } from "@/lib/reasons.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

// המפתח השמור, או ברירת המחדל. בשימוש גם בשיבוץ עצמו (בצד השרת).
export async function loadTiers(service) {
  const [row] = rowsOf(await service.entities.AppSetting.filter({ key: "payment_split" }, { limit: 1 }).catch(() => []));
  return tiersFromStored(row?.payment_tiers);
}

export async function loadTemplate(service, key) {
  const [row] = rowsOf(await service.entities.MessageTemplate.filter({ key }, { limit: 1 }).catch(() => []));
  return templateOf(key, row);
}

// כתיבה ובדיקה שהיא נשמרה. שגיאה מהמסד מוצגת למשתמש כמו שהיא, כדי שיהיה ברור מה נכשל.
async function writeAndCheck(write) {
  try {
    if (await write()) return { ok: true };
    return { ok: false, errors: { _form: "השמירה לא נקלטה במסד הנתונים. נסו שוב, ואם זה חוזר — צריך לפרסם מחדש את האפליקציה ב-Base44" } };
  } catch (e) {
    return { ok: false, errors: { _form: `השמירה נכשלה: ${e?.message || "שגיאה לא ידועה"}` } };
  }
}

// Infinity לא עובר ב-JSON — המדרגה האחרונה נשלחת לדפדפן עם upTo: null.
const forClient = (tiers) => tiers.map((t) => ({ ...t, upTo: Number.isFinite(t.upTo) ? t.upTo : null }));
export const tiersFromClient = (tiers) => tiers.map((t, i) => ({ ...t, upTo: i === tiers.length - 1 ? Infinity : t.upTo }));

export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    const tiers = await loadTiers(service);
    const templates = Object.fromEntries(await Promise.all(TEMPLATE_KEYS.map(async (k) => [k, await loadTemplate(service, k)])));
    const reasons = Object.fromEntries(await Promise.all(REASON_KINDS.map(async (k) => [k, await loadReasons(service, k)])));
    return { tiers: forClient(tiers), defaultTiers: forClient(SPLIT_TIERS), templates, reasons };
  });

// המפתח בלבד — לחלון השיבוץ.
export const getPaymentKey = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => forClient(await loadTiers(adminService(context))));

const tierSchema = z.object({ upTo: z.number().nullable(), lecturerPct: z.number() });

export const savePaymentKey = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ tiers: z.array(tierSchema).min(1).max(MAX_TIERS) }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const tiers = tiersFromClient(data.tiers);
    const error = tiersError(tiers);
    if (error) return { ok: false, errors: { _form: error } };
    const E = service.entities.AppSetting;
    const payload = { payment_tiers: tiersToStored(tiers) };
    return writeAndCheck(async () => {
      const [row] = rowsOf(await E.filter({ key: "payment_split" }, { limit: 1 }));
      if (row) await E.update(row.id, payload);
      else await E.create({ key: "payment_split", ...payload });
      // קוראים שוב מהמסד — ״נשמר״ רק כשהמפתח באמת נשמר.
      const saved = await loadTiers(service);
      return JSON.stringify(tiersToStored(saved)) === JSON.stringify(payload.payment_tiers);
    });
  });

export const saveMessageTemplate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    key: z.enum(TEMPLATE_KEYS),
    subject: z.string().trim().max(200).optional(),
    body: z.string().trim().min(1).max(4000),
  }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    if (TEMPLATES[data.key].hasSubject && !data.subject) return { ok: false, errors: { subject: "צריך נושא למייל" } };
    const E = service.entities.MessageTemplate;
    const payload = { body: data.body, ...(TEMPLATES[data.key].hasSubject ? { subject: data.subject } : {}) };
    return writeAndCheck(async () => {
      const [row] = rowsOf(await E.filter({ key: data.key }, { limit: 1 }));
      if (row) await E.update(row.id, payload);
      else await E.create({ key: data.key, ...payload });
      const saved = await loadTemplate(service, data.key);
      return saved.body === payload.body && (!payload.subject || saved.subject === payload.subject);
    });
  });

// רשימות הסיבות בלבד — לחלונות ״מי ביקש לשנות מועד״ ו״למה המרצה לא יכול״ במסכי הניהול.
export const getReasonLists = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = adminService(context);
    return Object.fromEntries(await Promise.all(REASON_KINDS.map(async (k) => [k, await loadReasons(service, k)])));
  });

const reasonSchema = z.object({
  key: z.string().max(32).optional(),
  label: z.string().trim().min(1).max(60),
  hidden: z.boolean().optional(),
});

export const saveReasonList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ kind: z.enum(REASON_KINDS), items: z.array(reasonSchema).min(1).max(30) }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const items = sanitizeReasons(data.kind, data.items).map(({ key, label, hidden }) => ({ key, label, ...(hidden ? { hidden: true } : {}) }));
    const E = service.entities.AppSetting;
    const res = await writeAndCheck(async () => {
      const [row] = rowsOf(await E.filter({ key: data.kind }, { limit: 1 }));
      if (row) await E.update(row.id, { reason_options: items });
      else await E.create({ key: data.kind, reason_options: items });
      // קוראים שוב מהמסד: Base44 מתעלם בשקט משדה שעוד לא פורסם — ״נשמר״ רק כשהרשימה באמת שם.
      const [saved] = rowsOf(await E.filter({ key: data.kind }, { limit: 1 }));
      const norm = (list) => JSON.stringify((list || []).map((x) => [x.key, x.label, !!x.hidden]));
      return norm(saved?.reason_options) === norm(items);
    });
    return res.ok ? { ok: true, items: sanitizeReasons(data.kind, items) } : res;
  });
