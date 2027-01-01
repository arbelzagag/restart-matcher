// ── שלב היישור מ-Monday ל-Base44. למנהל בלבד. ──
// תצוגה מקדימה (קריאה בלבד): אילו שדות יושלמו ב-Base44 בפריטים המקושרים, ואילו רשומות ייווצרו מפריטים שקיימים רק ב-Monday.
// כתיבה: השרת בונה את התוכנית מחדש רגע לפני, ובודק שכל שורה שנבחרה לא השתנתה. אם משהו השתנה — לא נכתב כלום.
// ב-Base44 נכתבים רק השדות שבהגדרות (pull/config), רק לשדה ריק, ובמצב ייבוא (כללי שלמות, בלי אוטומציות ובלי הודעות).
// ב-Monday נכתבת רק עמודת base44 של רשומה שנוצרה עכשיו (כמו בשלב הקישור). רק בבורדי test_sync.
// הכתיבה לפי הסדר, ועוצרת בשגיאה הראשונה. אחריה: דוח צל חדש ובדיקה שהשינויים נקלטו.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertRunning } from "@/lib/monday/sync/pause.server";
import { writeLinkColumn } from "@/lib/monday/client.server";
import { MONDAY_LINK, linkTarget } from "@/lib/monday/link/config";
import { linkBase, linkValue } from "@/lib/monday/link/plan";
import { MONDAY_PULL, PULL_BOARD_KEYS, pullTarget, pullWritable } from "@/lib/monday/pull/config";
import { assertWritable, createData, fillWrites, pullPlan } from "@/lib/monday/pull/plan";
import { checkPush } from "@/lib/monday/push/plan";
import { buildShadowReport } from "@/lib/monday/shadow/reports.server";
import { saveRecord } from "@/lib/schema/writer.server";

const FILL = new Set(["fill_base44", "fill_once"]);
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
  const target = pullTarget(key);
  if (!target?.enabled) throw fail("הבורד הזה עוד לא פתוח ליישור מ-Monday", 400);
  return target;
}

// הרשומות ואנשי הקשר שהדוח נבנה מהם, כדי לסמן כבר בתצוגה המקדימה שורה שאין בה מה לכתוב.
function lookupOf(report) {
  const byId = (rows) => new Map((rows || []).map((r) => [String(r.id), r]));
  const records = byId(report.source?.base44Records);
  const contacts = byId(report.source?.base44Related?.Contact);
  return { record: (id) => records.get(String(id ?? "")) || null, contact: (id) => contacts.get(String(id ?? "")) || null };
}

async function freshPlan(context, target) {
  const { board, report } = await buildShadowReport(context.getBase44().asServiceRole, target.key);
  return { board, report, plan: pullPlan({ report, target, lookup: lookupOf(report) }), truncated: report.truncated };
}

export const previewMondayPull = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(PULL_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    adminOnly(context);
    const target = enabledTarget(data.board);
    const { board, plan, truncated } = await freshPlan(context, target);
    const link = linkTarget(target.key);
    return { readAt: new Date().toISOString(), board: boardOut(board), route: link?.route || null, ...plan, truncated };
  });

// אימות אחרי כתיבה (קריאה בלבד). כשל בקריאה לא מבטל את מה שנכתב — רק מדווח.
async function verifyPull(context, target, results) {
  const done = results.filter((r) => r.status === "written");
  if (!done.length) return null;
  try {
    const { report, plan, truncated } = await freshPlan(context, target);
    const byItem = new Map((report.rows || []).filter((r) => r.kind === "pair").map((r) => [r.mondayItemId, r]));
    const missing = done.filter((w) => {
      const row = byItem.get(w.itemId);
      if (!row || row.match !== "link" || row.base44Id !== w.recordId) return true;
      const still = new Set((row.fields || []).filter((f) => FILL.has(f.action)).map((f) => f.field));
      return w.fields.some((f) => still.has(f));
    });
    return {
      checked: done.length,
      ok: done.length - missing.length,
      missing: missing.map((w) => ({ key: w.key, name: w.name })),
      summary: plan.summary,
      truncated: !!(truncated?.monday || truncated?.base44),
    };
  } catch (error) {
    return { error: String(error?.message || error).slice(0, 300) };
  }
}

async function loadByIds(service, entity, ids) {
  const list = [...new Set(ids.filter(Boolean).map(String))];
  if (!list.length) return new Map();
  return new Map(rowsOf(await service.entities[entity].filter({ id: { $in: list } }, { limit: list.length })).map((r) => [String(r.id), r]));
}

const PickSchema = z.object({ key: z.string().regex(/^[fn]:[A-Za-z0-9_-]{1,64}$/), sig: z.string().regex(/^[0-9a-f]{8}$/) });

export const applyMondayPull = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      board: z.enum(PULL_BOARD_KEYS),
      origin: z.string().max(200),
      picks: z.array(PickSchema).min(1).max(MONDAY_PULL.maxPerRun),
    })
  )
  .handler(async ({ context, data }) => {
    const started = Date.now();
    adminOnly(context);
    const target = enabledTarget(data.board);
    await assertRunning(context.getBase44().asServiceRole, data.board);
    const writable = pullWritable(target);
    const link = linkTarget(target.key);
    const base = linkBase(MONDAY_LINK, data.origin);
    if (!base) throw fail("כתובת הבסיס לקישור לא תקינה (רק https)", 400);
    const { board, plan, truncated } = await freshPlan(context, target);
    // קריאה חלקית יכולה להסתיר רשומה קיימת, ואז הייתה נוצרת רשומה כפולה — לא כותבים.
    if (truncated?.monday || truncated?.base44) throw fail("הקריאה נעצרה במגבלה, ולכן לא נכתב כלום", 409);
    const { accepted, rejected } = checkPush(plan, data.picks);
    const head = { at: new Date().toISOString(), board: boardOut(board), base };
    if (rejected.length) return { ...head, written: 0, rejected, results: [] };
    // יצירה רק כשעמודת base44 של אותו בורד פתוחה לכתיבה (link/config).
    if (accepted.some((r) => r.kind === "create") && !(link?.enabled && link.boardId === String(board.id)))
      throw fail("עמודת base44 בבורד הזה לא פתוחה לכתיבה, ולכן לא נוצרות רשומות", 409);

    // הרשומות המלאות של ההשלמות בלבד, ואנשי הקשר שלהן.
    const service = context.getBase44().asServiceRole;
    const records = await loadByIds(service, target.entity, accepted.filter((r) => r.kind === "fill").map((r) => r.recordId));
    const needsContact = Object.values(target.fields || {}).some((d) => d.to === "contact");
    const contacts = needsContact ? await loadByIds(service, "Contact", [...records.values()].map((r) => r.requester_contact_id)) : new Map();
    const save = (args) => saveRecord({ service, mode: "import", actor: { system: true, source: "monday_pull" }, ...args });

    const results = [];
    let stopped = false;
    // השורה הראשונה תמיד נכתבת; משם, שורה חדשה מתחילה רק בתוך זמן הכתיבה (מתחילת הבקשה).
    const deadline = started + MONDAY_PULL.timeBudgetMs;
    const planMs = Date.now() - started;
    let outOfTime = 0;
    for (const row of accepted) {
      const out = { key: row.key, kind: row.kind, itemId: row.itemId, recordId: row.recordId, name: row.name, fields: [], skipped: [] };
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
        if (row.kind === "fill") {
          const record = records.get(row.recordId);
          if (!record) throw new Error("הרשומה לא נמצאה ב-Base44");
          const { writes, skipped } = fillWrites(row, target, record, contacts.get(String(record.requester_contact_id ?? "")) || null);
          out.skipped = skipped;
          out.fields = row.fields.map((f) => f.field).filter((f) => !skipped.some((s) => s.field === f));
          if (!writes.length) {
            results.push({ ...out, status: "nothing_to_write" });
            continue;
          }
          for (const w of writes) {
            assertWritable(writable, w.entity, w.data);
            const res = await save({ entity: w.entity, id: w.id, data: w.data });
            if (!res.ok) throw new Error(`${w.entity}: ${errorsText(res.errors)}`);
          }
        } else {
          const { data: values, skipped } = createData(row, target);
          out.skipped = skipped;
          out.fields = row.fields.map((f) => f.field).filter((f) => !skipped.some((s) => s.field === f));
          if (!values[target.create.name]) throw new Error("אין שם לרשומה החדשה");
          assertWritable(writable, target.entity, values);
          const res = await save({ entity: target.entity, data: values });
          if (!res.ok) throw new Error(errorsText(res.errors));
          out.recordId = String(res.record.id);
          // הרשומה נוצרה: עכשיו עמודת base44 בפריט, כדי שהשניים יהיו מקושרים.
          try {
            await writeLinkColumn(link.boardId, row.itemId, link.column, linkValue(base, link, out.recordId, MONDAY_LINK.text));
          } catch (error) {
            throw new Error(`הרשומה נוצרה ב-Base44, אבל עמודת base44 ב-Monday לא נכתבה: ${error?.message || error}`);
          }
        }
        results.push({ ...out, status: "written" });
      } catch (error) {
        results.push({ ...out, status: "failed", error: String(error?.message || error).slice(0, 300) });
        stopped = true;
      }
    }
    const writeMs = Date.now() - started - planMs;
    const verify = Date.now() - started < MONDAY_PULL.verifyBeforeMs ? await verifyPull(context, target, results) : { skipped: "time" };
    const timing = { planMs, writeMs, totalMs: Date.now() - started };
    return { ...head, written: results.filter((r) => r.status === "written").length, rejected: [], results, verify, outOfTime, timeBudgetMs: MONDAY_PULL.timeBudgetMs, timing };
  });
