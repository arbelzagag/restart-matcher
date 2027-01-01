// ── סנכרון שוטף עם Monday: הלוגיקה המשותפת. רץ רק בשרת, ורק על בורדי test_sync שנפתחו (push/config, sync/config). ──
//
// !! מודול סנכרון אחד בלבד !!
// באפליקציה יכול לפעול רק מודול אחד שמסנכרן עם Monday. זה המודול (src/lib/monday/sync).
// אם ממזגים לכאן קוד שיש בו מודול סנכרון נוסף (למשל sales-sync, lecturer-sync או feedback-sync, שנקראים מ-automation.server בשמירה) —
// חובה לבחור אחד ולבטל את השני לפני המיזוג. שני מודולים שפועלים יחד דורסים זה את הערכים של זה, יוצרים פריטים כפולים,
// ועוקפים את הגדרות העמודות (sync/columns). זו הערה בלבד: אין בקוד חסימה שמונעת את זה. ראו גם AGENTS.md.
//
// משמש את "סנכרון עכשיו" בכרטיס הניהול, את הכפתור בראש כל מסך, ואת הסנכרון בשמירה (auto.server). בהמשך — גם ריצה מתוזמנת ו-webhook.
// syncBoard   — כל הזוגות המקושרים בבורד, בשני הכיוונים (sync/plan), ויצירת פריטים לרשומות שאין להן (לא חובה).
// syncRecords — רשומות מסוימות: רק הפריטים שלהן נקראים מ-Monday (לפי הזיכרון). רשומה בלי זיכרון — קריאת הבורד כולו.
// ל-Monday: רק עמודות הבורד (push/config). ל-Base44: רק השדות שבהגדרות (sync/config), במצב ייבוא, בלי אוטומציות והודעות.
// אחרי כתיבה: קריאה חוזרת של מה שנכתב, ושמירת הזיכרון מהמצב שנקרא (שורה לכל זוג, items.server).
import { getBoardsStructureCached, listShadowItems, pushCreateItem, pushMoveItem, pushStatusItem, pushUnlinkItem, pushUpdateItem } from "@/lib/monday/client.server";
import { MONDAY_LINK } from "@/lib/monday/link/config";
import { linkBase, linkValue } from "@/lib/monday/link/plan";
import { boardProblemText, checkBoard } from "@/lib/monday/push/board-check";
import { MONDAY_PUSH, groupFor, groupMoves, pushTarget } from "@/lib/monday/push/config";
import { readLinkedItems } from "@/lib/monday/push/linked.server";
import { pushPlan } from "@/lib/monday/push/plan";
import { extraLabels, itemValues } from "@/lib/monday/push/values";
import { buildShadowReport, readLabels } from "@/lib/monday/shadow/reports.server";
import { CONTACTS_SPEC } from "@/lib/monday/shadow/contacts";
import { CUSTOMERS_SPEC } from "@/lib/monday/shadow/customers";
import { FEEDBACK_SPEC } from "@/lib/monday/shadow/feedback";
import { LECTURERS_SPEC } from "@/lib/monday/shadow/lecturers";
import { LECTURES_SPEC } from "@/lib/monday/shadow/lectures";
import { SALES_SPEC } from "@/lib/monday/shadow/sales";
import { withColumns } from "@/lib/monday/sync/columns";
import { columnSettings } from "@/lib/monday/sync/columns.server";
import { MONDAY_AUTO, MONDAY_SYNC, MONDAY_SYNC_STATUS, conflictOf, syncTarget, syncWritable } from "@/lib/monday/sync/config";
import { openItemStore, saveItemError, saveItemMemory, storeOut } from "@/lib/monday/sync/items.server";
import { claimCreates, waitForCreates } from "@/lib/monday/sync/claims.server";
import { isPaused } from "@/lib/monday/sync/pause.server";
import { feedbackExtras } from "@/lib/monday/sync/feedback-extras.server";
import { GROUP_FIELD, STATUS_FIELD, copiesOf, unlinkedStatus, holdRejected, memoryFields, nextMemory, pullTargets, pushOnly, syncPlan } from "@/lib/monday/sync/plan";
import { labelSets } from "@/lib/monday/shadow/values";
import { FIELD_LABELS } from "@/lib/monday/shadow/report";
import { saveMemory } from "@/lib/monday/sync/state.server";
import { saveRecord } from "@/lib/schema/writer.server";
import { steadyService } from "@/lib/monday/sync/steady.server";
import { isUnsent, unsentText } from "@/lib/monday/sync/unsent";

export const SYNC_SPECS = { lecturers: LECTURERS_SPEC, customers: CUSTOMERS_SPEC, contacts: CONTACTS_SPEC, sales: SALES_SPEC, lectures: LECTURES_SPEC, feedback: FEEDBACK_SPEC };
// מה שנוסף על הסנכרון הרגיל של פריט, אחרי שהוא סונכרן ונשמר בזיכרון: (service, [{ recordId, itemId }]) ← Map(רשומה ← שגיאה).
const SYNC_EXTRAS = { feedback: feedbackExtras };
// כשל כאן לא מבטל את הסנכרון של הפריט: השגיאה נרשמת לרשומה, מוצגת כמו כל בעיית סנכרון, ומנוסה שוב.
async function runExtras(service, store, key, pairs) {
  if (!SYNC_EXTRAS[key] || !store.ready || !pairs.length || (await isPaused(service, key))) return new Map();
  const errors = await SYNC_EXTRAS[key](service, pairs).catch((error) => new Map(pairs.map((p) => [p.recordId, errText(error)])));
  if (!errors.size) return errors;
  const itemOf = new Map(pairs.map((p) => [p.recordId, p.itemId]));
  // קריאה חוזרת: השורה של פריט שנוצר עכשיו לא קיימת במה שנקרא בתחילת הריצה.
  const fresh = await openItemStore(service, key, { recordIds: [...errors.keys()] });
  for (const [recordId, error] of errors) await saveItemError(service, fresh, { recordId, itemId: itemOf.get(recordId), error });
  return errors;
}
const LABEL_TYPES = new Set(["status", "dropdown"]);
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (message, status) => Object.assign(new Error(message), { status });
const errText = (error) => String(error?.message || error).slice(0, 300);
// קישור לבורד אחר שלא נכתב, כי הפריט שם עוד לא נמצא (למשל איש קשר שנשמר באותו רגע).
const linkMissing = (skipped) => (skipped || []).some((s) => s.reason === "no_linked_item");
const boardOut = (board) => ({ key: board.key, id: board.id, name: board.name });
// שם השדה לתצוגה (דוח החריגות: בהודעה הופיע שם טכני). לפי הכותרת בהגדרות הבורדים, ואם אין — FIELD_LABELS.
const labelOfField = (k) => {
  for (const spec of Object.values(SYNC_SPECS)) {
    const f = spec.fields.find((x) => x.field === k);
    if (f?.label) return f.label;
  }
  return FIELD_LABELS[k] || k;
};
export const errorsText = (errors) =>
  Object.entries(errors || {})
    .map(([k, v]) => (k === "_form" ? v : `${labelOfField(k)}: ${v}`))
    .join("; ");

// הבורד פתוח לסנכרון שוטף ולדחיפה. אחרת — שגיאה (400). בלי הגדרות העמודות: למזהים, שמות ועמודות בלבד.
export function syncSetup(key) {
  const target = syncTarget(key);
  const push = pushTarget(key);
  if (!target?.enabled || !SYNC_SPECS[key] || !push?.enabled) throw fail("הבורד הזה עוד לא פתוח לסנכרון שוטף", 400);
  return { key, target, push, spec: SYNC_SPECS[key] };
}

// הגדרות הבורד לסנכרון, עם הגדרות העמודות של המנהל (sync/columns). כל תוכנית נבנית רק מכאן (planSync בודק).
export async function columnSetup(service, key, options = {}) {
  return withColumns(syncSetup(key), await columnSettings(service), options);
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

// עמודת "סטטוס סנכרון" (שלב 2, כלל 6) לתוכנית, או null: רק כשהיא מוגדרת לבורד ונקראה בפריטים. התוויות — ממבנה הבורד.
async function statusSetup(t, items, ttlMs) {
  const column = MONDAY_SYNC_STATUS.enabled ? t.push.statusColumn : null;
  if (!column || !(items || []).some((i) => (i.column_values || []).some((c) => c.id === column))) return null;
  const labels = await readLabels(t.push.boardId, [column], ttlMs);
  const active = labels.get(column)?.active;
  if (!active?.size) return null;
  return {
    column,
    label: MONDAY_SYNC_STATUS.label,
    labels: MONDAY_SYNC_STATUS.labels,
    active,
    errorReasons: new Set(MONDAY_SYNC_STATUS.errorReasons),
    required: MONDAY_SYNC_STATUS.required?.[t.key] || [],
  };
}

// פריטים לא מקושרים (החלטה 18): רק "סטטוס סנכרון" נכתב, עד limit פריטים. כשל בפריט אחד לא עוצר את השאר.
async function writeUnlinked(service, t, rows, limit = MONDAY_SYNC_STATUS.unlinkedPerRun) {
  const out = [];
  for (const r of rows.slice(0, Math.max(0, limit))) {
    if (await isPaused(service, t.key)) break;
    try {
      await pushStatusItem(t.push.boardId, r.itemId, r.status);
      out.push({ ...r, written: true });
    } catch (error) {
      out.push({ ...r, written: false, error: errText(error) });
    }
  }
  return { results: out, waiting: Math.max(0, rows.length - out.length) };
}

// פעמון: פריטים לא מקושרים שהשתנו ב-Monday ← "סטטוס סנכרון" שלהם (ממתין להשלמת פרטים / לא מקושר). רק הפריטים האלה נקראים.
export async function syncUnlinkedItems(service0, key, itemIds) {
  const service = steadyService(service0);
  if (await isPaused(service, key)) return { results: [], waiting: 0, skipped: "paused" };
  const t = await columnSetup(service, key);
  const ids = [...new Set((itemIds || []).map(String))].filter((id) => /^\d{1,20}$/.test(id));
  if (!ids.length || !MONDAY_SYNC_STATUS.enabled || !t.push.statusColumn) return { results: [], waiting: 0 };
  const { unlinked, truncated } = await planSync(service, t, null, { itemIds: ids, ttlMs: MONDAY_AUTO.structureCacheMs, pull: false });
  if (truncated?.monday || truncated?.base44) return { results: [], waiting: 0, skipped: "truncated" };
  return writeUnlinked(service, t, unlinked);
}

// כפילות (החלטה 2): ניתוק ההעתקים — עמודת base44 מתרוקנת ו"סטטוס סנכרון" ← "לא מקושר" (אם התווית פעילה).
async function unlinkCopies(t, copies, ttlMs) {
  const col = MONDAY_SYNC_STATUS.enabled ? t.push.statusColumn : null;
  const unlinked = MONDAY_SYNC_STATUS.labels.unlinked;
  const label = col && (await readLabels(t.push.boardId, [col], ttlMs)).get(col)?.active?.has(unlinked) ? unlinked : null;
  const out = [];
  for (const c of copies) {
    try {
      await pushUnlinkItem(t.push.boardId, c.itemId, label);
      out.push({ ...c, status: "unlinked" });
    } catch (error) {
      out.push({ ...c, status: "failed", error: errText(error) });
    }
  }
  return out;
}

// הדוח, ההקשר שהוא חושב לפיו, והתוכנית. memory: Map, או null כשאין זיכרון זמין.
// itemIds: רק הפריטים האלה נקראים מ-Monday. pull: false — בלי משיכה ל-Base44 (סנכרון בשמירה).
// onlyRecords (Set): רק השורות של הרשומות האלה בתוכנית (המצבים של כל הזוגות נשארים, לזיכרון).
// fixCopies: העתקים של פריט מקושר (החלטה 2) מתנתקים, והדוח נקרא שוב. רק בסנכרון שכותב (לא בתצוגה מקדימה).
export async function planSync(service, t, memory, { itemIds = null, cache = null, ttlMs = 0, pull = true, onlyRecords = null, fixCopies = false } = {}) {
  if (!t.columns) throw fail("הסנכרון נקרא בלי הגדרות העמודות", 500);
  let { board, report, server } = await buildShadowReport(service, t.key, { itemIds, cache, ttlMs });
  let copies = [];
  const found = fixCopies && memory ? copiesOf(report, memory) : [];
  if (found.length && !report.truncated?.monday) {
    copies = await unlinkCopies(t, found, ttlMs);
    if (copies.some((c) => c.status === "unlinked")) ({ board, report, server } = await buildShadowReport(service, t.key, { itemIds, cache, ttlMs }));
  }
  const labelCols = t.spec.fields.filter((f) => LABEL_TYPES.has(f.type)).map((f) => f.col);
  const base = server?.ctx || { labels: labelCols.length ? await readLabels(t.push.boardId, labelCols, ttlMs) : new Map() };
  // ערכים שהדוח מעביר לשרת בלבד (למשל טביעת פרטי הבנק של מרצה): להשוואה, לא יוצאים מהשרת.
  const ctx = server?.extra ? { ...base, ...server.extra } : base;
  const status = await statusSetup(t, report.source?.mondayItems, ttlMs);
  let raw = syncPlan({ fill: t.columns.fill, spec: t.spec, target: t.target, report, items: report.source?.mondayItems, records: report.source?.base44Records, ctx, memory, conflict: conflictOf(t.target), groups: groupMoves(t.push), status });
  if (onlyRecords) raw = { ...raw, rows: raw.rows.filter((r) => onlyRecords.has(r.recordId)) };
  const plan = pull ? holdRejected(raw, await dryRunPulls(service, raw.rows)) : pushOnly(raw);
  // פריטים לא מקושרים שה"סטטוס סנכרון" שלהם צריך להשתנות (החלטה 18). לא חלק מהתוכנית — נכתבים בנפרד.
  const unlinked = unlinkedStatus({ spec: t.spec, report, items: report.source?.mondayItems, status, ctx });
  return { board, report, ctx, plan, truncated: report.truncated, copies, unlinked };
}

// הרשומות המלאות (למשל פרטי בנק, שלא יוצאים בדוח) והפריטים המקושרים בבורדים אחרים — למה שנדחף או נוצר.
async function writeContext(service, t, ctx, recordIds, fieldNames) {
  const ids = [...new Set(recordIds.map(String))];
  const full = ids.length
    ? new Map(rowsOf(await service.entities[t.push.entity].filter({ id: { $in: ids } }, { limit: ids.length })).map((r) => [String(r.id), r]))
    : new Map();
  const fieldsOf = new Map(t.spec.fields.map((f) => [f.field, f]));
  const fields = [...new Set(fieldNames)].map((f) => fieldsOf.get(f)).filter(Boolean);
  const linkedItems = await readLinkedItems(t.spec, fields);
  return { full, fieldsOf, writeCtx: Object.keys(linkedItems).length ? { ...ctx, linkedItems } : ctx };
}

// ביצוע שורות התוכנית, לפי הסדר: משיכה ל-Base44 ואז דחיפה ל-Monday. stopOnError: עוצר בשגיאה הראשונה (סנכרון בורד).
// deadline: אחריו לא מתחילים שורה חדשה (השורה הראשונה תמיד רצה). linksLater: ראו syncRecords.
export async function executeRows(service, t, rows, ctx, { deadline = Infinity, stopOnError = true, linksLater = false } = {}) {
  const todo = rows.filter((r) => r.push.length || r.pull.length);
  const pushRows = todo.filter((r) => r.push.length);
  const { full, fieldsOf, writeCtx } = pushRows.length
    ? await writeContext(service, t, ctx, pushRows.map((r) => r.recordId), pushRows.flatMap((r) => r.push.map((f) => f.field)))
    : { full: new Map(), fieldsOf: new Map(), writeCtx: ctx };
  const writable = syncWritable(t.target);
  const results = [];
  let stopped = false;
  let paused = false;
  let outOfTime = 0;
  for (const row of todo) {
    // conflicts: ערכים שנדרסו בגלל כלל ההתנגשות, עם מה שהיה בשני הצדדים.
    const conflicts = [...row.push, ...row.pull].filter((x) => x.conflict).map(({ field, label, monday, base44, conflict }) => ({ field, label, monday, base44, conflict }));
    // writes: מה נכתב ל-Base44 (ישות, מזהה, שדות, הרשומה אחרי) — כדי שהריצה המתוזמנת תעביר את זה לבורדים האחרים.
    const out = { key: row.key, itemId: row.itemId, recordId: row.recordId, name: row.name, pushed: [], pulled: [], skipped: [], conflicts, writes: [] };
    // השבתה שנלחצה באמצע הריצה: עוצרים לפני השורה הבאה. ההפעלה מחדש משלימה את השאר.
    paused ||= await isPaused(service, t.key);
    if (stopped || paused) {
      results.push({ ...out, status: "not_attempted", ...(paused && { reason: "paused" }) });
      continue;
    }
    if (results.length > 0 && Date.now() >= deadline) {
      results.push({ ...out, status: "not_attempted", reason: "time_budget" });
      outOfTime += 1;
      continue;
    }
    try {
      if (row.pull.length) {
        // לפי רשומת היעד: הרשומה עצמה, או איש הקשר / הלקוח שלה. רק השדות שבהגדרות.
        const byTarget = new Map();
        for (const p of row.pull) {
          for (const field of Object.keys(p.data)) if (!writable[p.entity]?.has(field)) throw fail(`אסור לכתוב לשדה הזה: ${p.entity}.${field}`, 403);
          if (p.entity === t.target.entity && p.id !== row.recordId) throw fail("רשומת יעד לא צפויה", 403);
          const k = `${p.entity}:${p.id}`;
          if (!byTarget.has(k)) byTarget.set(k, { entity: p.entity, id: p.id, data: {} });
          Object.assign(byTarget.get(k).data, p.data);
        }
        for (const w of byTarget.values()) {
          const res = await saveRecord({ service, entity: w.entity, id: w.id, data: w.data, mode: "import", actor: { system: true, source: "monday_sync" } });
          if (!res.ok) throw new Error(`Base44 (${w.entity}): ${errorsText(res.errors)}`);
          out.writes.push({ entity: w.entity, id: String(w.id), fields: Object.keys(w.data), record: res.record || { id: w.id } });
        }
        out.pulled = row.pull.map((p) => p.field);
      }
      if (row.push.length) {
        const record = full.get(row.recordId);
        if (!record) throw new Error("הרשומה לא נמצאה ב-Base44");
        const fields = row.push.filter((f) => f.field !== GROUP_FIELD && f.field !== STATUS_FIELD);
        const move = row.push.find((f) => f.field === GROUP_FIELD);
        const st = row.push.find((f) => f.field === STATUS_FIELD);
        const current = Object.fromEntries(fields.map((f) => [f.field, f.monday]));
        const { name, values, skipped } = itemValues(fields.map((f) => fieldsOf.get(f.field)).filter(Boolean), record, writeCtx, current);
        // ריקון (clear): רק אם השדה עדיין ריק ב-Base44 גם עכשיו (דילוג "empty"). ערך שנוסף בינתיים נכתב כרגיל.
        for (const p of fields.filter((f) => f.clear)) {
          const i = skipped.findIndex((x) => x.field === p.field && x.reason === "empty");
          if (i < 0) continue;
          const f = fieldsOf.get(p.field);
          const keep = extraLabels(f, writeCtx, p.monday);
          values[f.col] = keep.length ? { labels: keep } : null;
          skipped.splice(i, 1);
        }
        if (name !== null) values.name = name;
        // "סטטוס סנכרון": ערך שלא נכתב עכשיו מסיבה שבהגדרות (למשל פריט מקושר שלא נמצא) ← "שגיאת סנכרון". רק כשהוא שונה ממה שיש.
        // גם כשהתוכנית לא ביקשה לשנות את הסטטוס (st ריק): הפריט "מסונכרן", והקישור החסר מתברר רק כאן.
        const now = st || row.statusNow;
        const label = now?.errorLabel && skipped.some((x) => isUnsent(x, { linksLater })) ? now.errorLabel : st?.status;
        if (label && label !== now.monday) {
          values[t.push.statusColumn] = { label };
          out.status = label;
        }
        if (Object.keys(values).length) await pushUpdateItem(t.push.boardId, row.itemId, values);
        // העברת קבוצה: אחרי הכתיבה. אם הסטטוס שקבע את הקבוצה לא נכתב — הפריט נשאר בקבוצה שלו.
        if (move) {
          if (move.statusField && skipped.some((x) => x.field === move.statusField)) skipped.push({ field: GROUP_FIELD, label: move.label, reason: "status_not_written" });
          else await pushMoveItem(t.push.boardId, row.itemId, move.group);
        }
        out.skipped = skipped;
        // "סטטוס סנכרון" לא נספר כשדה שנדחף (הוא ב-status), כדי שלא יופיע ברשימת השדות שעברו.
        out.pushed = row.push.map((f) => f.field).filter((f) => f !== STATUS_FIELD && !skipped.some((s) => s.field === f));
      }
      results.push({ ...out, status: "written" });
    } catch (error) {
      results.push({ ...out, status: "failed", error: errText(error) });
      if (stopOnError) stopped = true;
    }
  }
  return { results, outOfTime };
}

// כתובת הבסיס לקישור בפריט חדש: מההגדרות, מהעמוד שממנו לחצו (origin), ואם אין — הכתובת שרוב הקישורים בבורד משתמשים בה.
export function createBase(origin, items, linkColumn) {
  const direct = linkBase(MONDAY_LINK, origin);
  if (direct) return direct;
  const counts = new Map();
  for (const item of items || []) {
    const cell = (item.column_values || []).find((c) => c.id === linkColumn);
    let url = null;
    try {
      url = cell?.value ? JSON.parse(cell.value)?.url : null;
    } catch {
      url = null;
    }
    let base = null;
    try {
      base = url ? linkBase({ baseUrl: null }, new URL(url).origin) : null;
    } catch {
      base = null;
    }
    if (base) counts.set(base, (counts.get(base) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

// בורד בלי אף קישור (למשל בורד חדש), ובלי origin (סנכרון בשמירה): הכתובת לפי בורד פתוח אחר שכבר יש בו קישורים.
// קריאה של עמודת base44 בלבד, ורק כשאין כתובת מהבורד עצמו.
async function otherBoardBase(key) {
  for (const b of MONDAY_PUSH.boards) {
    if (!b.enabled || b.key === key) continue;
    const { items } = await listShadowItems(b.boardId, [b.linkColumn]);
    const base = createBase(null, items, b.linkColumn);
    if (base) return base;
  }
  return null;
}

// רשומות שאין להן פריט: יצירת פריט עם קישור, לפי שלב הדחיפה (חלק 2). רק שורות "מוכנות" (לא כפילות ולא מוחזקות).
// recordIds: רק הרשומות האלה (Set). max: כמה לכל היותר. מחזיר גם כמה מחכות (waiting).
// lock: תפיסה לפני היצירה (claims.server). רשומה שסנכרון אחר יוצר עכשיו חוזרת כ-elsewhere, ולא נוצרת.
//   finish — לקרוא אחרי שהזיכרון נשמר, כדי שמי שמחכה ימשיך. false — רק כשישות הזיכרון לא קיימת.
// exclude (Set): רשומות שהיה להן פריט (בזיכרון) והוא כבר לא מקושר — לא נוצר להן פריט חדש (אולי נמחק ב-Monday בכוונה).
export async function createMissing(service, t, report, ctx, { recordIds = null, exclude = null, origin = null, max = MONDAY_AUTO.createsPerRun, deadline = Infinity, ttlMs = 0, lock = true, linksLater = false } = {}) {
  const plan = pushPlan({ report, spec: t.spec });
  let rows = plan.rows.filter((r) => r.kind === "create" && r.status === "ready");
  if (recordIds) rows = rows.filter((r) => recordIds.has(r.recordId));
  const excluded = exclude ? rows.filter((r) => exclude.has(r.recordId)).length : 0;
  if (exclude) rows = rows.filter((r) => !exclude.has(r.recordId));
  let waiting = rows.length;
  rows = rows.slice(0, Math.max(0, max));
  const noop = async () => {};
  if (!rows.length) return { results: [], waiting, excluded, elsewhere: [], finish: noop };
  const base = createBase(origin, report.source?.mondayItems, t.push.linkColumn) || (await otherBoardBase(t.key));
  if (!base) throw fail("אין כתובת בסיס לקישור בפריט חדש (https)", 400);
  // מבנה הבורד לפני כתיבה: עמודה חסרה, בארכיון או מסוג אחר חוסמת.
  const { boards } = await getBoardsStructureCached([t.push.boardId], ttlMs);
  const problems = checkBoard({ target: t.push, spec: t.spec, board: (boards || []).find((b) => String(b.id) === t.push.boardId) || null });
  if (problems.length) throw fail(`מבנה הבורד לא מתאים, ולכן לא נוצר פריט: ${problems.map(boardProblemText).join("; ")}`, 409);
  // "סטטוס סנכרון" (שלב 2, כלל 6): פריט חדש נוצר "מסונכרן", או "שגיאת סנכרון" כשיש בו ערך שלא נכתב (למשל הקישור ללקוח) —
  // רק כשהעמודה והתווית קיימות ופעילות בבורד.
  const statusCol = MONDAY_SYNC_STATUS.enabled ? t.push.statusColumn : null;
  const statusColumn = statusCol ? ((boards || []).find((b) => String(b.id) === t.push.boardId)?.columns || []).find((c) => c.id === statusCol) : null;
  const statusActive = statusColumn && !statusColumn.archived ? labelSets(statusColumn).active : new Set();
  const statusLabel = (skipped) => [skipped.some((x) => isUnsent(x, { linksLater })) && MONDAY_SYNC_STATUS.labels.error, MONDAY_SYNC_STATUS.labels.synced].find((l) => l && statusActive.has(l));
  // התפיסה לפני קריאת הרשומה המלאה, כדי שהפריט ייווצר מהערכים העדכניים.
  const claim = lock ? await claimCreates(service, t.key, rows.map((r) => r.recordId)) : null;
  const elsewhere = claim ? rows.filter((r) => !claim.mine.has(r.recordId)).map((r) => r.recordId) : [];
  waiting -= elsewhere.length;
  if (claim) rows = rows.filter((r) => claim.mine.has(r.recordId));
  if (!rows.length) return { results: [], waiting, excluded, elsewhere, finish: noop };
  let context;
  try {
    context = await writeContext(service, t, ctx, rows.map((r) => r.recordId), rows.flatMap((r) => r.fields.map((f) => f.field)));
  } catch (error) {
    for (const row of rows) await claim?.release(row.recordId);
    throw error;
  }
  const { full, fieldsOf, writeCtx } = context;
  const results = [];
  for (const row of rows) {
    const out = { recordId: row.recordId, name: row.name, itemId: null };
    const paused = await isPaused(service, t.key);
    if (paused || (results.length > 0 && Date.now() >= deadline)) {
      await claim?.release(row.recordId);
      results.push({ ...out, status: "not_attempted", reason: paused ? "paused" : "time_budget" });
      continue;
    }
    try {
      const record = full.get(row.recordId);
      if (!record) throw new Error("הרשומה לא נמצאה ב-Base44");
      const current = Object.fromEntries(row.fields.map((f) => [f.field, f.from]));
      const { name, values, skipped } = itemValues(row.fields.map((f) => fieldsOf.get(f.field)).filter(Boolean), record, writeCtx, current);
      if (!name) throw new Error("אין שם לפריט החדש");
      values[t.push.linkColumn] = linkValue(base, t.push, row.recordId, MONDAY_LINK.text);
      const label = statusLabel(skipped);
      if (label) values[t.push.statusColumn] = { label };
      out.itemId = await pushCreateItem(t.push.boardId, groupFor(t.push, values), name, values);
      await claim?.created(row.recordId, out.itemId);
      results.push({ ...out, status: "created", skipped, missingLink: linkMissing(skipped) });
    } catch (error) {
      await claim?.release(row.recordId);
      results.push({ ...out, status: "failed", error: errText(error) });
    }
  }
  return { results, waiting, excluded, elsewhere, finish: claim ? claim.finish : noop };
}

// הזיכרון לזוגות שנקראו, לשמירה בשורות: [{ itemId, recordId, f, error }]. errorOf: Map(רשומה ← מה לא נכתב ל-Monday).
function memoryEntries(spec, states, previous, errorOf = new Map()) {
  const next = nextMemory({ spec, states, previous });
  return [...next].map(([itemId, { r, f }]) => ({ itemId, recordId: r, f, error: errorOf.get(String(r)) || null }));
}

// מה לא נכתב ל-Monday בכל רשומה, כטקסט: Map(רשומה ← טקסט). listOf: Map(רשומה ← [שדה שלא נכתב או מוחזק]).
// קישור לרשומה שאין לה פריט: גם הסיבה, מהבעיה השמורה של אותה רשומה בבורד שלה (למשל לקוח שנראה כפול).
async function unsentTexts(service, listOf, { linksLater = false } = {}) {
  const lists = [...listOf].map(([id, list]) => [String(id), list.filter((x) => isUnsent(x, { linksLater }))]).filter(([, list]) => list.length);
  const refs = new Map();
  for (const x of lists.flatMap(([, list]) => list)) if (x.reason === "no_linked_item" && x.board && x.ref) refs.set(x.board, (refs.get(x.board) || new Set()).add(x.ref));
  const why = new Map();
  for (const [board, ids] of refs) {
    const store = await openItemStore(service, board, { recordIds: [...ids] }).catch(() => null);
    for (const row of store?.byRecord.values() || []) if (row.last_error) why.set(`${board}:${row.record_id}`, String(row.last_error).slice(0, 160));
  }
  return new Map(lists.map(([id, list]) => [id, unsentText(list, (board, ref) => why.get(`${board}:${ref}`) || null)]));
}

// נקודת המוצא של בורד, לפני שפותחים בו עמודה לעריכה: קריאה בלבד מ-Monday, ושמירת הזיכרון של מה שזהה עכשיו בשני הצדדים.
// בלי זה, העריכה הראשונה ב-Monday אחרי הפתיחה נראית כמו "שונה בלי זיכרון", ו-Base44 היה דורס אותה.
export async function rememberBoard(service0, key) {
  const service = steadyService(service0);
  const since = new Date().toISOString();
  const t = await columnSetup(service, key);
  const store = await openItemStore(service, key);
  if (!store.ready) throw fail("זיכרון הסנכרון לא זמין, ולכן אי אפשר לפתוח עמודה כרגע", 503);
  const { plan, truncated } = await planSync(service, t, store.memory, { ttlMs: MONDAY_AUTO.structureCacheMs, pull: false });
  if (truncated?.monday || truncated?.base44) throw fail("הקריאה מ-Monday נעצרה במגבלה, ולכן העמודה לא נפתחה", 409);
  const saved = await saveItemMemory(service, store, memoryEntries(t.spec, plan.states, store.memory), { skipSince: since });
  if (!saved.saved) throw fail(`זיכרון הסנכרון לא נשמר, ולכן העמודה לא נפתחה (${saved.error || saved.reason})`, 503);
  return { pairs: plan.summary.pairs };
}

// ── סנכרון של בורד שלם: הכרטיס בעמוד הניהול והכפתור בראש המסך. ──
// sig: חתימת התצוגה המקדימה (בכרטיס). אם התוכנית השתנתה — לא נכתב כלום. creates: גם יצירת פריטים לרשומות שאין להן.
// keepGoing: שורה שנכשלת לא עוצרת את השאר, והשגיאה נרשמת לרשומה (כמו בסנכרון של רשומה). להשלמה אחרי השבתה.
export async function syncBoard(service0, key, { sig = null, creates = false, origin = null, started = Date.now(), keepGoing = false } = {}) {
  const service = steadyService(service0);
  if (await isPaused(service, key)) return { paused: true, changed: false, held: [], written: 0, results: [], created: null, extraErrors: [], unsent: [], unlinked: { results: [], waiting: 0 } };
  const t = await columnSetup(service, key);
  const store = await openItemStore(service, key);
  const memory = store.memory;
  const ttlMs = MONDAY_AUTO.structureCacheMs;
  // העתקים מתנתקים (החלטה 2) — רק בריצה בלי תצוגה מקדימה (sig), כדי שהתוכנית שאושרה לא תשתנה בגללם.
  const { board, plan, ctx, truncated, report, copies, unlinked } = await planSync(service, t, memory, { ttlMs, fixCopies: !sig });
  // קריאה חלקית יכולה להסתיר שינוי (או פריט קיים) — לא כותבים, וגם לא שומרים זיכרון.
  if (truncated?.monday || truncated?.base44) throw fail("הקריאה נעצרה במגבלה, ולכן לא נכתב כלום", 409);
  const head = { at: new Date().toISOString(), board: boardOut(board), memory: storeOut(store), copies };
  if (sig && sig !== plan.sig) return { ...head, changed: true, results: [], written: 0 };

  const deadline = started + MONDAY_SYNC.timeBudgetMs;
  const planMs = Date.now() - started;
  const { results, outOfTime } = await executeRows(service, t, plan.rows, ctx, { deadline, stopOnError: !keepGoing });
  // פריטים לא מקושרים (החלטה 18): רק בריצה בלי תצוגה מקדימה, ורק כשנשאר זמן.
  const unlinkedOut = !sig && unlinked.length && Date.now() < deadline ? await writeUnlinked(service, t, unlinked) : { results: [], waiting: sig ? 0 : unlinked.length };
  let created = null;
  if (creates && (keepGoing || !results.some((r) => r.status === "failed"))) {
    try {
      // רשומה שהייתה מקושרת (יש לה זיכרון) ואין לה עכשיו פריט — לא נוצרת מחדש.
      const linkedNow = new Set([...plan.states.values()].map((s) => s.recordId));
      const exclude = new Set([...(memory?.values() || [])].map((m) => m.r).filter((r) => !linkedNow.has(r)));
      const createDeadline = Math.max(deadline, Date.now() + (MONDAY_SYNC.createBudgetMs || 0));
      created = await createMissing(service, t, report, ctx, { origin, deadline: createDeadline, ttlMs, exclude, lock: store.ready });
    } catch (error) {
      created = { results: [], waiting: 0, error: errText(error) };
    }
  }
  const writeMs = Date.now() - started - planMs;

  // אימות ושמירת הזיכרון: מדוח חדש אחרי הכתיבה. בלי כתיבה — מהקריאה שכבר נעשתה.
  const wrote = results.some((r) => r.status === "written") || created?.results?.some((r) => r.status === "created");
  let verify = null;
  let after = { plan, truncated };
  if (wrote) {
    if (Date.now() - started < MONDAY_SYNC.verifyBeforeMs) {
      try {
        after = await planSync(service, t, memory, { ttlMs });
        const still = new Map(after.plan.rows.map((r) => [r.itemId, new Set([...r.push, ...r.pull].map((f) => f.field))]));
        const done = results.filter((r) => r.status === "written");
        const missing = done.filter((r) => [...r.pushed, ...r.pulled].some((f) => still.get(r.itemId)?.has(f)));
        verify = { checked: done.length, ok: done.length - missing.length, missing: missing.map((r) => ({ key: r.key, name: r.name })), summary: after.plan.summary };
      } catch (error) {
        verify = { error: errText(error) };
        after = null;
      }
    } else {
      verify = { skipped: "time" };
      after = null;
    }
  }
  // הזיכרון נשמר רק ממצב שנקרא במלואו. כשהאימות לא רץ — לא נשמר, וההרצה הבאה תשמור.
  if (after?.truncated?.monday || after?.truncated?.base44) after = null;
  let saved = { saved: false, reason: "no_fresh_read" };
  // מה לא נכתב ל-Monday (מהשורות שבוצעו, ומשדות מוחזקים). שורה שלא הגיע תורה — הבעיה הקודמת שלה נשארת.
  const listOf = new Map(plan.rows.map((r) => [r.recordId, [...r.hold]]));
  for (const r of [...results, ...(created?.results || [])]) if (r.skipped?.length) listOf.set(r.recordId, [...(listOf.get(r.recordId) || []), ...r.skipped]);
  const unsentOf = await unsentTexts(service, listOf);
  const errorOf = new Map(unsentOf);
  for (const r of results) {
    const before = r.status === "not_attempted" && store.byItem.get(String(r.itemId))?.last_error;
    if (before) errorOf.set(String(r.recordId), before);
  }
  if (after && store.ready) {
    // זוג שסונכרן בשמירה בזמן ההרצה הזו: הזיכרון שלו עדכני יותר, ולא נדרס.
    saved = await saveItemMemory(service, store, memoryEntries(t.spec, after.plan.states, memory, errorOf), { skipSince: new Date(started).toISOString() });
  } else if (after && store.legacyOnly) {
    saved = await saveMemory(service, key, store.legacy, nextMemory({ spec: t.spec, states: after.plan.states, previous: memory }), memoryFields(t.spec));
  } else if (after) saved = { saved: false, reason: "unavailable" };
  await created?.finish?.();
  // רק זוגות שסונכרנו: הזיכרון שלהם נשמר, ושום שורה לא נכשלה.
  const bad = new Set(results.filter((r) => r.status !== "written").map((r) => String(r.recordId)));
  const extraErrors = saved.saved && !sig
    ? await runExtras(service, store, key, [...after.plan.states].filter(([, s]) => !bad.has(s.recordId)).map(([itemId, s]) => ({ recordId: s.recordId, itemId })))
    : new Map();
  if (keepGoing && store.ready) {
    const failed = [...results, ...(created?.results || [])].filter((r) => r.status === "failed");
    if (failed.length) {
      const fresh = await openItemStore(service, key, { recordIds: failed.map((r) => r.recordId) });
      for (const r of failed) await saveItemError(service, fresh, { recordId: r.recordId, itemId: r.itemId, error: r.error });
    }
  }
  // finish היא פונקציה, והתוצאה עוברת לדפדפן.
  if (created) delete created.finish;
  const timing = { planMs, writeMs, totalMs: Date.now() - started };
  // השדות שלא עברו לאף צד: שם הפריט, השדה והסיבה בלבד (בלי הערכים).
  const held = plan.rows.flatMap((r) => r.hold.map((h) => ({ name: r.name, label: h.label, reason: h.reason, message: h.message || null })));
  return {
    ...head,
    changed: false,
    held,
    written: results.filter((r) => r.status === "written").length,
    results,
    created,
    verify,
    outOfTime,
    extraErrors: [...extraErrors].map(([recordId, error]) => ({ recordId, error })),
    // פריטים שסונכרנו ויש בהם ערך שלא נכתב ל-Monday (sync/unsent). נשמר כבעיה של הרשומה.
    unsent: [...unsentOf].map(([recordId, text]) => ({ recordId, name: [...plan.rows, ...(created?.results || [])].find((r) => r.recordId === recordId)?.name || null, text })),
    unlinked: unlinkedOut,
    timeBudgetMs: MONDAY_SYNC.timeBudgetMs,
    memorySaved: saved,
    timing,
  };
}

// רשומות שסנכרון אחר יוצר להן פריט עכשיו: מחכים שיסיים, ואז מסנכרנים את הפריט שנוצר — כדי שמה שנשמר בינתיים יעבור גם הוא.
// לא נוצר פריט (הסנכרון האחר נכשל, או לא סיים בזמן) — לא נוסה; הוא רושם את השגיאה שלו, והריצה המתוזמנת מנסה שוב.
async function syncElsewhere(service, key, ids, outcome, { pull, origin, linksLater }) {
  let records = [];
  try {
    const found = await waitForCreates(service, key, ids);
    if (found.size) ({ records } = await syncRecords(service, key, [...found.keys()], { pull, origin, linksLater, creates: false, itemHints: found }));
  } catch (error) {
    records = ids.map((id) => ({ recordId: id, status: "not_attempted", error: errText(error) }));
  }
  for (const id of ids) Object.assign(outcome.get(id), { status: "not_attempted" }, records.find((r) => r.recordId === id), { createdElsewhere: true });
}

// ── סנכרון של רשומות מסוימות בבורד אחד: בשמירה (pull: false) ובכפתור בעמוד רשומה (pull: true). ──
// לכל רשומה: הפריט שלה לפי הזיכרון ← קריאה של הפריטים האלה בלבד. רשומה בלי זיכרון, או שהקישור שלה השתנה ← קריאת הבורד כולו:
//   זוג מקושר — מסונכרן; רשומה בלי פריט — נוצר פריט (creates); התאמה בלי קישור, כפילות — שגיאה לטיפול בכרטיסי הניהול.
// שגיאה נשמרת בשורת הזיכרון של הרשומה, ומוצגת ליד הכפתור. הכפתור (והריצה המתוזמנת בהמשך) מנסה שוב.
// items: פריטים ב-Monday שהפעילו את הסנכרון (פעמון, ריצה מתוזמנת). נקראים יחד עם הפריטים שבזיכרון, כדי שהעתק של פריט
// מקושר (החלטה 2) יזוהה ויתנתק גם בלי קריאת הבורד כולו.
// fill: השלמה חד-פעמית מהפריט לרשומה שנפתחה ממנו (from-item), גם בעמודות חסומות.
// linksLater: מיד אחרי הריצה הזו הרשומה מסונכרנת שוב, אחרי שנוצרו הפריטים שהיא מקשרת אליהם. קישור חסר לא נרשם עכשיו כבעיה.
// itemHints: Map(רשומה ← פריט) — פריטים שסנכרון אחר יצר זה עתה, כשהזיכרון שלהם עוד לא נשמר.
export async function syncRecords(service0, key, recordIds, { pull = false, creates = MONDAY_AUTO.createsOnSave, origin = null, cache = null, started = Date.now(), items = [], itemHints = null, fill = false, linksLater = false } = {}) {
  const service = steadyService(service0);
  if (await isPaused(service, key)) {
    const all = [...new Set((recordIds || []).map(String).filter(Boolean))];
    return { board: key, paused: true, records: all.map((id) => ({ recordId: id, status: "paused", itemId: null, pushed: [], pulled: [], held: [] })) };
  }
  // קריאות Base44 של הריצה הזו: משותפות לקריאה הצרה, לקריאת הבורד כולו ולאימות (כשלא נמשך כלום ל-Base44).
  const reads = cache || new Map();
  const t = await columnSetup(service, key, { fill });
  const ids = [...new Set((recordIds || []).map(String).filter(Boolean))];
  const outcome = new Map(ids.map((id) => [id, { recordId: id, status: "unchanged", itemId: null, pushed: [], pulled: [], held: [] }]));
  if (!ids.length) return { board: key, records: [] };
  const ttlMs = MONDAY_AUTO.structureCacheMs;
  const deadline = started + MONDAY_SYNC.timeBudgetMs;
  const store = await openItemStore(service, key, { recordIds: ids });
  const memory = store.memory;

  // הפריט של כל רשומה: משורת הזיכרון שלה, ואם אין — מהזיכרון הישן.
  const itemOf = new Map();
  for (const [item, row] of store.byItem) itemOf.set(String(row.record_id), item);
  if (store.legacy?.available) for (const [item, m] of store.legacy.memory) if (outcome.has(m.r) && !itemOf.has(m.r)) itemOf.set(m.r, item);

  for (const [id, item] of itemHints || []) if (outcome.has(id) && !itemOf.has(id)) itemOf.set(id, item);

  let wide = ids.filter((id) => !itemOf.has(id));
  // העתקים שהתנתקו (החלטה 2) בקריאות של הריצה הזו.
  const copies = [];
  // רשומות שהיה להן פריט, והוא כבר לא מקושר אליהן (נמחק, או שהקישור שלו השתנה).
  const lost = new Set();
  const parts = [];
  const known = ids.filter((id) => itemOf.has(id));
  if (known.length) {
    const extra = (items || []).map(String).filter((id) => /^\d{1,20}$/.test(id));
    const narrow = await planSync(service, t, memory, { itemIds: [...new Set([...known.map((id) => itemOf.get(id)), ...extra])], cache: reads, ttlMs, pull, fixCopies: true });
    copies.push(...(narrow.copies || []));
    // רק זוג שעדיין מקושר לאותו פריט. אחרת (הקישור השתנה, הפריט נמחק) — קריאת הבורד כולו.
    const linked = new Map((narrow.report.rows || []).filter((r) => r.kind === "pair" && r.match === "link").map((r) => [r.base44Id, r.mondayItemId]));
    const ok = new Set(known.filter((id) => linked.get(id) === itemOf.get(id)));
    for (const id of known) if (!ok.has(id)) lost.add(id);
    wide = [...wide, ...lost];
    parts.push({ ...narrow, ids: ok });
  }
  // הרצאות: רשומה שלא שייכת לבורד ואין לה פריט — לא קוראים את הבורד בשבילה.
  if (wide.length && t.spec.onBoard) {
    const recs = rowsOf(await service.entities[t.push.entity].filter({ id: { $in: wide } }, { limit: wide.length }));
    const on = new Set(recs.filter((r) => t.spec.onBoard(r, {})).map((r) => String(r.id)));
    for (const id of wide) if (!on.has(id)) outcome.get(id).status = "not_on_board";
    wide = wide.filter((id) => on.has(id));
  }
  let wideRead = null;
  if (wide.length) {
    wideRead = await planSync(service, t, memory, { cache: reads, ttlMs, pull, onlyRecords: new Set(wide), fixCopies: true });
    copies.push(...(wideRead.copies || []));
    if (wideRead.truncated?.monday || wideRead.truncated?.base44) {
      for (const id of wide) Object.assign(outcome.get(id), { status: "failed", error: "הקריאה נעצרה במגבלה" });
      wideRead = null;
    } else {
      const ids2 = new Set(wide);
      parts.push({ ...wideRead, ids: new Set(wide.filter((id) => (wideRead.report.rows || []).some((r) => r.kind === "pair" && r.match === "link" && r.base44Id === id))) });
      // מה שאינו זוג מקושר: נוצר פריט, או שגיאה לטיפול.
      for (const r of wideRead.report.rows || []) {
        if (!ids2.has(String(r.base44Id))) continue;
        const o = outcome.get(String(r.base44Id));
        if (r.kind === "pair" && r.match !== "link") Object.assign(o, { status: "failed", itemId: r.mondayItemId, error: "נמצא פריט תואם ב-Monday שעוד לא מקושר — לקשר בכרטיס הקישור" });
        else if (r.kind === "conflict") Object.assign(o, { status: "failed", itemId: r.mondayItemId, error: "כמה פריטים ב-Monday מתאימים לרשומה הזו" });
        else if (r.kind === "base44_only" && r.actions?.[0] === "hold_create") Object.assign(o, { status: "failed", error: `לא נוצר פריט: הרשומה נראית כפולה${(r.problems || []).some((p) => p.code === "duplicate_record") ? " (יש רשומה נוספת עם אותו שם או מזהה)" : ""}` });
        else if (r.kind === "base44_only" && lost.has(o.recordId))
          Object.assign(o, { status: "failed", itemId: itemOf.get(o.recordId) || null, error: "הפריט ב-Monday בארכיון, נמחק, או שהקישור שלו השתנה — לא נוצר פריט חדש. כשמשחזרים אותו ב-Monday, הסנכרון ממשיך" });
        else if (r.kind === "base44_only") o.status = creates ? "to_create" : "not_created";
      }
    }
  }

  // ביצוע: לכל קריאה — רק השורות של הרשומות שלה.
  const touched = new Set();
  for (const part of parts) {
    const rows = part.plan.rows.filter((r) => part.ids.has(r.recordId));
    for (const r of rows) Object.assign(outcome.get(r.recordId), { itemId: r.itemId, held: r.hold.map((h) => ({ field: h.field, label: h.label || null, reason: h.reason, message: h.message || null })) });
    for (const id of part.ids) {
      const o = outcome.get(id);
      o.itemId ||= itemOf.get(id) || [...part.plan.states].find(([, s]) => s.recordId === id)?.[0] || null;
      if (o.itemId) touched.add(o.itemId);
    }
    const { results } = await executeRows(service, t, rows, part.ctx, { deadline, stopOnError: false, linksLater });
    for (const res of results) {
      const o = outcome.get(res.recordId);
      Object.assign(o, { status: res.status === "written" ? "synced" : res.status, pushed: res.pushed, pulled: res.pulled, writes: res.writes || [], error: res.error || null, skipped: res.skipped, ...(linkMissing(res.skipped) && { missingLink: true }) });
    }
  }
  const createIds = new Set([...outcome.values()].filter((o) => o.status === "to_create").map((o) => o.recordId));
  let made = null;
  if (createIds.size && wideRead) {
    try {
      made = await createMissing(service, t, wideRead.report, wideRead.ctx, { recordIds: createIds, origin, max: createIds.size, deadline, ttlMs, lock: store.ready, linksLater });
      for (const res of made.results) {
        Object.assign(outcome.get(res.recordId), { status: res.status, itemId: res.itemId, error: res.error || null, skipped: res.skipped, ...(res.missingLink && { missingLink: true }) });
        if (res.itemId) touched.add(res.itemId);
      }
    } catch (error) {
      for (const id of createIds) Object.assign(outcome.get(id), { status: "failed", error: errText(error) });
    }
  }

  // unsent: הרשומה סונכרנה, ויש בה ערך שלא נכתב ל-Monday (sync/unsent). נשמר עם הזיכרון, כבעיה של הרשומה.
  const unsentOf = await unsentTexts(service, new Map([...outcome.values()].filter((o) => !["failed", "not_attempted"].includes(o.status)).map((o) => [o.recordId, [...o.held, ...(o.skipped || [])]])), { linksLater });
  for (const o of outcome.values()) {
    delete o.skipped;
    if (unsentOf.has(o.recordId)) o.unsent = unsentOf.get(o.recordId);
  }

  // זיכרון: אחרי כתיבה — מקריאה חוזרת של הפריטים שנגעו בהם. בלי כתיבה — ממה שכבר נקרא.
  const wrote = [...outcome.values()].some((o) => ["synced", "created"].includes(o.status));
  let states = new Map(parts.flatMap((p) => [...p.plan.states].filter(([, s]) => p.ids.has(s.recordId))));
  let saved = { saved: false, reason: "nothing" };
  if (wrote && touched.size) {
    try {
      // Base44 נקרא מחדש רק אם הריצה כתבה אליו (משיכה). אחרת — אותן קריאות, וחוסכים קריאות רשימה (מגבלת הקצב).
      const pulledAny = [...outcome.values()].some((o) => (o.pulled || []).length);
      const again = await planSync(service, t, memory, { itemIds: [...touched], ttlMs, pull: false, cache: pulledAny ? null : reads });
      states = new Map([...again.plan.states].filter(([, s]) => outcome.has(s.recordId)));
    } catch (error) {
      states = null;
      saved = { saved: false, reason: "verify_failed", error: errText(error) };
    }
  }
  if (states && store.ready) {
    const okIds = new Set([...outcome.values()].filter((o) => !["failed", "not_attempted"].includes(o.status)).map((o) => o.recordId));
    const entries = memoryEntries(t.spec, new Map([...states].filter(([, s]) => okIds.has(s.recordId))), memory, unsentOf);
    if (entries.length) saved = await saveItemMemory(service, store, entries);
  }
  await made?.finish();
  if (made?.elsewhere.length) await syncElsewhere(service, key, made.elsewhere, outcome, { pull, origin, linksLater });
  if (saved.saved) {
    const done = [...outcome.values()].filter((o) => o.itemId && ["unchanged", "synced", "created"].includes(o.status) && !o.createdElsewhere);
    const errors = await runExtras(service, store, key, done.map((o) => ({ recordId: o.recordId, itemId: o.itemId })));
    for (const [id, error] of errors) if (outcome.has(id)) outcome.get(id).extraError = error;
  }
  for (const o of outcome.values()) if (o.status === "failed") await saveItemError(service, store, { recordId: o.recordId, itemId: o.itemId, error: o.error });
  return { board: key, records: [...outcome.values()], memorySaved: saved, memory: storeOut(store), copies };
}
