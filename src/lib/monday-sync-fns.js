// ── חלק 4, סנכרון שוטף. למנהל בלבד. בשלב הזה מופעל בכפתור; הפעלה אוטומטית תקרא לאותה לוגיקה. ──
// תצוגה מקדימה (קריאה בלבד): מה יעבור לאן בזוגות המקושרים, ומה מוחזק ולמה.
// סנכרון: השרת בונה את התוכנית מחדש. אם נשלחה חתימה מהתצוגה המקדימה והתוכנית השתנתה — לא נכתב כלום.
// ל-Monday: רק עמודות הבורד (push/config). ל-Base44: רק השדות שבהגדרות (sync/config), במצב ייבוא, בלי אוטומציות והודעות.
// הכתיבה לפי הסדר ועוצרת בשגיאה הראשונה. אחריה: דוח צל חדש, אימות, ושמירת הזיכרון מהמצב שנקרא בו.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { pushUpdateItem } from "@/lib/monday/client.server";
import { pushTarget } from "@/lib/monday/push/config";
import { readLinkedItems } from "@/lib/monday/push/linked.server";
import { itemValues } from "@/lib/monday/push/values";
import { buildShadowReport, readLabels } from "@/lib/monday/shadow/reports.server";
import { CUSTOMERS_SPEC } from "@/lib/monday/shadow/customers";
import { LECTURERS_SPEC } from "@/lib/monday/shadow/lecturers";
import { LECTURES_SPEC } from "@/lib/monday/shadow/lectures";
import { SALES_SPEC } from "@/lib/monday/shadow/sales";
import { MONDAY_SYNC, SYNC_BOARD_KEYS, conflictOf, syncTarget, syncWritable } from "@/lib/monday/sync/config";
import { bothFields, holdRejected, nextMemory, pullTargets, syncPlan } from "@/lib/monday/sync/plan";
import { loadMemory, saveMemory } from "@/lib/monday/sync/state.server";
import { saveRecord } from "@/lib/schema/writer.server";

const SPECS = { lecturers: LECTURERS_SPEC, customers: CUSTOMERS_SPEC, sales: SALES_SPEC, lectures: LECTURES_SPEC };
const LABEL_TYPES = new Set(["status", "dropdown"]);
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (message, status) => Object.assign(new Error(message), { status });
const boardOut = (board) => ({ key: board.key, id: board.id, name: board.name });
const errorsText = (errors) =>
  Object.entries(errors || {})
    .map(([k, v]) => (k === "_form" ? v : `${k}: ${v}`))
    .join("; ");

function adminOnly(context) {
  if (context.user.role !== "admin") throw fail("Forbidden", 403);
}

function enabledTarget(key) {
  const target = syncTarget(key);
  const push = pushTarget(key);
  if (!target?.enabled || !SPECS[key] || !push?.enabled) throw fail("הבורד הזה עוד לא פתוח לסנכרון שוטף", 400);
  return { target, push, spec: SPECS[key] };
}

// הדוח, ההקשר שהוא חושב לפיו, והתוכנית. memory: Map, או null כשהזיכרון לא זמין.
async function freshSync(service, { target, push, spec }, memory) {
  const { board, report, server } = await buildShadowReport(service, target.key);
  const labelCols = spec.fields.filter((f) => LABEL_TYPES.has(f.type)).map((f) => f.col);
  const ctx = server?.ctx || { labels: labelCols.length ? await readLabels(push.boardId, labelCols) : new Map() };
  const raw = syncPlan({ spec, target, report, items: report.source?.mondayItems, records: report.source?.base44Records, ctx, memory, conflict: conflictOf(target) });
  const plan = holdRejected(raw, await dryRunPulls(service, raw.rows));
  return { board, report, ctx, plan, truncated: report.truncated };
}

// בדיקה יבשה של כל כתיבה ל-Base44 (כל כללי הישות, בלי לכתוב). מה שנדחה — מוחזק עם ההודעה, ולא עוצר את הסנכרון.
async function dryRunPulls(service, rows) {
  const rejected = new Map();
  for (const w of pullTargets(rows)) {
    const res = await saveRecord({ service, entity: w.entity, id: w.id, data: w.data, mode: "import", dryRun: true, actor: { system: true, source: "monday_sync" } });
    if (!res.ok) rejected.set(w.key, errorsText(res.errors).slice(0, 200));
  }
  return rejected;
}

const memoryOut = (loaded) => ({
  available: loaded.available,
  repairable: !!loaded.repairable,
  syncedAt: loaded.syncedAt || null,
  pairs: loaded.memory?.size ?? 0,
  parts: loaded.parts || 0,
  error: loaded.error || null,
});
const planOut = (plan) => ({ rows: plan.rows, summary: plan.summary, sig: plan.sig });

export const previewMondaySync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    adminOnly(context);
    const t = enabledTarget(data.board);
    const service = context.getBase44().asServiceRole;
    const loaded = await loadMemory(service, t.target.key);
    const { board, plan, truncated } = await freshSync(service, t, loaded.available ? loaded.memory : null);
    return { readAt: new Date().toISOString(), board: boardOut(board), route: t.push.route, conflict: conflictOf(t.target), memory: memoryOut(loaded), ...planOut(plan), truncated };
  });

export const runMondaySync = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SYNC_BOARD_KEYS), sig: z.string().regex(/^[0-9a-f]{8}$/).optional() }))
  .handler(async ({ context, data }) => {
    const started = Date.now();
    adminOnly(context);
    const t = enabledTarget(data.board);
    const { target, push, spec } = t;
    const service = context.getBase44().asServiceRole;
    const loaded = await loadMemory(service, target.key);
    const memory = loaded.available ? loaded.memory : null;
    const { board, plan, ctx, truncated } = await freshSync(service, t, memory);
    // קריאה חלקית יכולה להסתיר שינוי — לא כותבים, וגם לא שומרים זיכרון.
    if (truncated?.monday || truncated?.base44) throw fail("הקריאה נעצרה במגבלה, ולכן לא נכתב כלום", 409);
    const head = { at: new Date().toISOString(), board: boardOut(board), memory: memoryOut(loaded) };
    if (data.sig && data.sig !== plan.sig) return { ...head, changed: true, results: [], written: 0 };

    const todo = plan.rows.filter((r) => r.push.length || r.pull.length);
    // הרשומות המלאות של מה שנדחף (למשל פרטי בנק, שלא יוצאים בדוח), והפריטים המקושרים בבורדים אחרים.
    const pushIds = [...new Set(todo.filter((r) => r.push.length).map((r) => r.recordId))];
    const full = pushIds.length
      ? new Map(rowsOf(await service.entities[push.entity].filter({ id: { $in: pushIds } }, { limit: pushIds.length })).map((r) => [String(r.id), r]))
      : new Map();
    const fieldsOf = new Map(spec.fields.map((f) => [f.field, f]));
    const pushFields = [...new Set(todo.flatMap((r) => r.push.map((f) => f.field)))].map((f) => fieldsOf.get(f)).filter(Boolean);
    const linkedItems = await readLinkedItems(spec, pushFields);
    const writeCtx = Object.keys(linkedItems).length ? { ...ctx, linkedItems } : ctx;
    const writable = syncWritable(target);

    const results = [];
    let stopped = false;
    const deadline = started + MONDAY_SYNC.timeBudgetMs;
    const planMs = Date.now() - started;
    let outOfTime = 0;
    for (const row of todo) {
      // conflicts: ערכים שנדרסו בגלל כלל ההתנגשות, עם מה שהיה בשני הצדדים.
      const conflicts = [...row.push, ...row.pull].filter((x) => x.conflict).map(({ field, label, monday, base44, conflict }) => ({ field, label, monday, base44, conflict }));
      const out = { key: row.key, itemId: row.itemId, recordId: row.recordId, name: row.name, pushed: [], pulled: [], skipped: [], conflicts };
      if (stopped) {
        results.push({ ...out, status: "not_attempted" });
        continue;
      }
      if (results.length > 0 && Date.now() >= deadline) {
        results.push({ ...out, status: "not_attempted", reason: "time_budget" });
        outOfTime += 1;
        continue;
      }
      try {
        if (row.pull.length) {
          // לפי רשומת היעד: הרשומה עצמה, או איש הקשר שלה. רק השדות שבהגדרות.
          const byTarget = new Map();
          for (const p of row.pull) {
            for (const field of Object.keys(p.data)) if (!writable[p.entity]?.has(field)) throw fail(`אסור לכתוב לשדה הזה: ${p.entity}.${field}`, 403);
            if (p.entity === target.entity && p.id !== row.recordId) throw fail("רשומת יעד לא צפויה", 403);
            const k = `${p.entity}:${p.id}`;
            if (!byTarget.has(k)) byTarget.set(k, { entity: p.entity, id: p.id, data: {} });
            Object.assign(byTarget.get(k).data, p.data);
          }
          for (const w of byTarget.values()) {
            const res = await saveRecord({ service, entity: w.entity, id: w.id, data: w.data, mode: "import", actor: { system: true, source: "monday_sync" } });
            if (!res.ok) throw new Error(`Base44 (${w.entity}): ${errorsText(res.errors)}`);
          }
          out.pulled = row.pull.map((p) => p.field);
        }
        if (row.push.length) {
          const record = full.get(row.recordId);
          if (!record) throw new Error("הרשומה לא נמצאה ב-Base44");
          const current = Object.fromEntries(row.push.map((f) => [f.field, f.monday]));
          const { name, values, skipped } = itemValues(row.push.map((f) => fieldsOf.get(f.field)).filter(Boolean), record, writeCtx, current);
          out.skipped = skipped;
          if (name !== null) values.name = name;
          if (Object.keys(values).length) await pushUpdateItem(push.boardId, row.itemId, values);
          out.pushed = row.push.map((f) => f.field).filter((f) => !skipped.some((s) => s.field === f));
        }
        results.push({ ...out, status: "written" });
      } catch (error) {
        results.push({ ...out, status: "failed", error: String(error?.message || error).slice(0, 300) });
        stopped = true;
      }
    }
    const writeMs = Date.now() - started - planMs;

    // אימות ושמירת הזיכרון: מדוח צל חדש אחרי הכתיבה. בלי כתיבה — מהקריאה שכבר נעשתה.
    let verify = null;
    let after = { plan };
    if (results.some((r) => r.status === "written")) {
      if (Date.now() - started < MONDAY_SYNC.verifyBeforeMs) {
        try {
          after = await freshSync(service, t, memory);
          const still = new Map(after.plan.rows.map((r) => [r.itemId, new Set([...r.push, ...r.pull].map((f) => f.field))]));
          const done = results.filter((r) => r.status === "written");
          const missing = done.filter((r) => [...r.pushed, ...r.pulled].some((f) => still.get(r.itemId)?.has(f)));
          verify = { checked: done.length, ok: done.length - missing.length, missing: missing.map((r) => ({ key: r.key, name: r.name })), summary: after.plan.summary };
        } catch (error) {
          verify = { error: String(error?.message || error).slice(0, 300) };
          after = null;
        }
      } else {
        verify = { skipped: "time" };
        after = null;
      }
    }
    // הזיכרון נשמר רק ממצב שנקרא במלואו. כשהאימות לא רץ — לא נשמר, וההרצה הבאה תשמור.
    if (after?.truncated?.monday || after?.truncated?.base44) after = null;
    const saved = after
      ? await saveMemory(service, target.key, loaded, nextMemory({ spec, states: after.plan.states, previous: memory }), bothFields(spec))
      : { saved: false, reason: "no_fresh_read" };
    const timing = { planMs, writeMs, totalMs: Date.now() - started };
    return { ...head, changed: false, written: results.filter((r) => r.status === "written").length, results, verify, outOfTime, timeBudgetMs: MONDAY_SYNC.timeBudgetMs, memorySaved: saved, timing };
  });
