// ── שלב הדחיפה מ-Base44 ל-Monday. למנהל בלבד. ──
// תצוגה מקדימה (קריאה בלבד): מה ייכתב לכל פריט מקושר, ואילו רשומות ייווצרו ב-Monday.
// כתיבה: השרת בונה את התוכנית מחדש רגע לפני, ובודק שכל שורה שנבחרה לא השתנתה. אם משהו השתנה — לא נכתב כלום.
// הערכים מחושבים בשרת מהרשומה המלאה ב-Base44. פרטי בנק נכתבים ל-Monday ולא חוזרים לדפדפן.
// נכתבות רק העמודות שברשימה של הבורד (push/config), ורק בבורדי test_sync שנפתחו לדחיפה. ב-Base44 לא נכתב כלום.
// הכתיבה לפי הסדר, ועוצרת בשגיאה הראשונה. אחריה: קריאה חוזרת של הבורד ובדיקה שהשינויים נקלטו.
// לפני הכתיבה (וכבר בתצוגה המקדימה) נקרא מבנה הבורד: עמודה חסרה, בארכיון או מסוג אחר חוסמת את הכתיבה (push/board-check).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure, listShadowItems, pushCreateItem, pushUpdateItem } from "@/lib/monday/client.server";
import { linkBase, linkValue } from "@/lib/monday/link/plan";
import { MONDAY_LINK } from "@/lib/monday/link/config";
import { boardProblemText, checkBoard } from "@/lib/monday/push/board-check";
import { MONDAY_PUSH, PUSH_BOARD_KEYS, groupFor, pushTarget } from "@/lib/monday/push/config";
import { checkPush, pushPlan } from "@/lib/monday/push/plan";
import { itemValues } from "@/lib/monday/push/values";
import { buildShadowReport, readLabels } from "@/lib/monday/shadow/reports.server";
import { recordIdFromLink } from "@/lib/monday/shadow/values";
import { CUSTOMERS_SPEC } from "@/lib/monday/shadow/customers";
import { LECTURERS_SPEC } from "@/lib/monday/shadow/lecturers";
import { LECTURES_SPEC } from "@/lib/monday/shadow/lectures";
import { SALES_SPEC } from "@/lib/monday/shadow/sales";

const SPECS = { lecturers: LECTURERS_SPEC, customers: CUSTOMERS_SPEC, sales: SALES_SPEC, lectures: LECTURES_SPEC };
const LABEL_TYPES = new Set(["status", "dropdown"]);
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (message, status) => Object.assign(new Error(message), { status });

function adminOnly(context) {
  if (context.user.role !== "admin") throw fail("Forbidden", 403);
}

function enabledTarget(key) {
  const target = pushTarget(key);
  if (!target?.enabled || !SPECS[key]) throw fail("הבורד הזה עוד לא פתוח לדחיפה", 400);
  return target;
}

// מבנה הבורד (קריאה בלבד) ← רשימת בעיות. רשימה ריקה = אפשר לכתוב.
async function readBoardCheck(target) {
  const { boards } = await getBoardsStructure([target.boardId]);
  const board = (boards || []).find((b) => String(b.id) === target.boardId) || null;
  return checkBoard({ target, spec: SPECS[target.key], board });
}

async function freshPlan(context, target, { structure = false } = {}) {
  const [{ board, report, server }, boardCheck] = await Promise.all([
    buildShadowReport(context.getBase44().asServiceRole, target.key),
    structure ? readBoardCheck(target) : null,
  ]);
  return { board, report, server, plan: pushPlan({ report, spec: SPECS[target.key] }), truncated: report.truncated, boardCheck };
}

const boardOut = (board) => ({ key: board.key, id: board.id, name: board.name });

// עמודת קישור לבורד אחר (למשל הלקוח של פנייה): מזהה רשומה ב-Base44 ← הפריט בבורד השני שעמודת base44 שלו מצביעה עליה.
// קריאה בלבד, רק של עמודת base44. רשומה ששני פריטים מצביעים עליה ← null (לא בוחרים ביניהם).
async function readLinkedItems(spec, fields) {
  const keys = [...new Set(fields.filter((f) => f.type === "board_relation" && f.relationBoard && f.push !== false).map((f) => f.relationBoard))];
  const out = {};
  for (const key of keys) {
    const other = pushTarget(key);
    if (!other) continue;
    const { items, truncated } = await listShadowItems(other.boardId, [other.linkColumn]);
    if (truncated) continue;
    const map = new Map();
    for (const item of items) {
      const id = recordIdFromLink((item.column_values || []).find((c) => c.id === other.linkColumn), other.route);
      if (id) map.set(id, map.has(id) ? null : String(item.id));
    }
    out[key] = map;
  }
  return out;
}

export const previewMondayPush = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(PUSH_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    adminOnly(context);
    const target = enabledTarget(data.board);
    const { board, plan, truncated, boardCheck } = await freshPlan(context, target, { structure: true });
    return { readAt: new Date().toISOString(), board: boardOut(board), route: target.route, ...plan, truncated, boardCheck };
  });

// אימות אחרי כתיבה (קריאה בלבד). כשל בקריאה לא מבטל את מה שנכתב — רק מדווח.
async function verifyPush(context, target, results) {
  const done = results.filter((r) => r.status === "written");
  if (!done.length) return null;
  try {
    const { report, plan, truncated } = await freshPlan(context, target);
    const pairs = (report.rows || []).filter((r) => r.kind === "pair");
    const byItem = new Map(pairs.map((r) => [r.mondayItemId, r]));
    const missing = done.filter((w) => {
      const row = byItem.get(w.itemId);
      if (!row || row.match !== "link" || row.base44Id !== w.recordId) return true;
      const still = new Set((row.fields || []).filter((f) => f.action === "update_monday").map((f) => f.field));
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

const PickSchema = z.object({ key: z.string().regex(/^[uc]:[A-Za-z0-9_-]{1,64}$/), sig: z.string().regex(/^[0-9a-f]{8}$/) });

export const applyMondayPush = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      board: z.enum(PUSH_BOARD_KEYS),
      origin: z.string().max(200),
      picks: z.array(PickSchema).min(1).max(MONDAY_PUSH.maxPerRun),
    })
  )
  .handler(async ({ context, data }) => {
    const started = Date.now();
    adminOnly(context);
    const target = enabledTarget(data.board);
    const spec = SPECS[target.key];
    const base = linkBase(MONDAY_LINK, data.origin);
    if (!base) throw fail("כתובת הבסיס לקישור לא תקינה (רק https)", 400);
    const { board, plan, truncated, server, boardCheck } = await freshPlan(context, target, { structure: true });
    if (boardCheck.length) throw fail(`מבנה הבורד לא מתאים, ולכן לא נכתב כלום: ${boardCheck.map(boardProblemText).join("; ")}`, 409);
    // קריאה חלקית יכולה להסתיר פריט קיים, ואז היה נוצר פריט כפול — לא כותבים.
    if (truncated?.monday || truncated?.base44) throw fail("הקריאה נעצרה במגבלה, ולכן לא נכתב כלום", 409);
    const { accepted, rejected } = checkPush(plan, data.picks);
    const head = { at: new Date().toISOString(), board: boardOut(board), base };
    if (rejected.length) return { ...head, written: 0, rejected, results: [] };

    // הרשומות המלאות של מה שנבחר בלבד, ותוויות העמודות שנכתבות לפי שם.
    const service = context.getBase44().asServiceRole;
    const ids = [...new Set(accepted.map((r) => r.recordId))];
    const full = new Map(rowsOf(await service.entities[target.entity].filter({ id: { $in: ids } }, { limit: ids.length })).map((r) => [String(r.id), r]));
    // ההקשר שהדוח חושב לפיו (למשל איש הקשר הראשי של לקוח). בורד בלי הקשר — רק התוויות.
    const labelCols = spec.fields.filter((f) => LABEL_TYPES.has(f.type)).map((f) => f.col);
    const ctx = server?.ctx || { labels: labelCols.length ? await readLabels(target.boardId, labelCols) : new Map() };
    const fieldsOf = new Map(spec.fields.map((f) => [f.field, f]));
    // רק לשדות שנבחרו: הפריטים המקושרים בבורד השני.
    const chosenFields = [...new Set(accepted.flatMap((r) => r.fields.map((f) => f.field)))].map((f) => fieldsOf.get(f)).filter(Boolean);
    const linkedItems = await readLinkedItems(spec, chosenFields);
    const writeCtx = Object.keys(linkedItems).length ? { ...ctx, linkedItems } : ctx;

    const results = [];
    let stopped = false;
    // השורה הראשונה תמיד נכתבת; משם, שורה חדשה מתחילה רק בתוך זמן הכתיבה (מתחילת הבקשה).
    const deadline = started + MONDAY_PUSH.timeBudgetMs;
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
        const record = full.get(row.recordId);
        if (!record) throw new Error("הרשומה לא נמצאה ב-Base44");
        const current = Object.fromEntries(row.fields.map((f) => [f.field, f.from]));
        const { name, values, skipped } = itemValues(row.fields.map((f) => fieldsOf.get(f.field)).filter(Boolean), record, writeCtx, current);
        out.skipped = skipped;
        out.fields = row.fields.map((f) => f.field).filter((f) => !skipped.some((s) => s.field === f));
        if (row.kind === "update") {
          if (name !== null) values.name = name;
          if (!Object.keys(values).length) {
            results.push({ ...out, status: "nothing_to_write" });
            continue;
          }
          await pushUpdateItem(target.boardId, row.itemId, values);
        } else {
          if (!name) throw new Error("אין שם לפריט החדש");
          values[target.linkColumn] = linkValue(base, target, row.recordId, MONDAY_LINK.text);
          out.itemId = await pushCreateItem(target.boardId, groupFor(target, values), name, values);
        }
        results.push({ ...out, status: "written" });
      } catch (error) {
        results.push({ ...out, status: "failed", error: String(error?.message || error).slice(0, 300) });
        stopped = true;
      }
    }
    const writeMs = Date.now() - started - planMs;
    const verify = Date.now() - started < MONDAY_PUSH.verifyBeforeMs ? await verifyPush(context, target, results) : { skipped: "time" };
    // הזמנים נשמרים בקובץ התוצאה, כדי לכוון את זמן הכתיבה לפי מה שקורה בפועל.
    const timing = { planMs, writeMs, totalMs: Date.now() - started };
    return { ...head, written: results.filter((r) => r.status === "written").length, rejected: [], results, verify, outOfTime, timeBudgetMs: MONDAY_PUSH.timeBudgetMs, timing };
  });
