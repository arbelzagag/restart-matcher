// ── התראות מ-Monday ← סנכרון הפריטים שבהן ("הפעמון"). משותף למשיכה מ-n8n, ובהמשך לכתובת הישירה (אחרי הפרסום). ──
// לכל התראה: האם להפעיל סנכרון (act.js). הפריטים מקובצים לפי בורד, וכל בורד מסונכרן פעם אחת בליבה המשותפת
// (syncChangedItems): הפריט נקרא מחדש מ-Monday, ומסונכרן לפי אותם כללים של הכפתור ושל הריצה המתוזמנת, בלי יצירת פריטים.
// מה שנכתב ל-Base44 עובר גם לבורדים האחרים (propagateWrites), כמו בכפתור.
// מה שחוזר: לכל התראה — מה נעשה (סטטוס, שמות השדות, סיבה), בלי ערכים ובלי שמות של אנשים. הרשומות שנכתבו לא יוצאות מכאן.
import { getKeyUser } from "@/lib/monday/client.server";
import { propagateWrites } from "@/lib/monday/sync/auto.server";
import { MONDAY_AUTO, MONDAY_EVENTS, MONDAY_SYNC_STATUS, MONDAY_TICK } from "@/lib/monday/sync/config";
import { holdText } from "@/lib/monday/sync/hold-text";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { isBoardPaused } from "@/lib/monday/sync/pause";
import { pauseState } from "@/lib/monday/sync/pause.server";
import { GROUP_FIELD } from "@/lib/monday/sync/plan";
import { syncSetup } from "@/lib/monday/sync/run.server";
import { syncChangedItems } from "@/lib/monday/sync/tick.server";
import { SKIP_TEXT, eventDecision, isOwnEvent, syncedColumns } from "@/lib/monday/webhook/act";

const errText = (error) => String(error?.message || error || "שגיאה לא ידועה").slice(0, 300);

// הבורדים שפתוחים לסנכרון מהתראות: Map(מזהה בורד ← { key, t, columns }). בורד שלא פתוח לסנכרון שוטף — לא נכלל.
export function eventBoards(config = MONDAY_EVENTS, order = MONDAY_AUTO.order) {
  const out = new Map();
  for (const key of order) {
    if (!config.boards?.[key]) continue;
    let t;
    try {
      t = syncSetup(key);
    } catch {
      continue;
    }
    out.set(String(t.push.boardId), { key, t, columns: syncedColumns(t.spec, t.push.linkColumn, [MONDAY_SYNC_STATUS.enabled && t.push.statusColumn]) });
  }
  return out;
}

// משתמש מפתח ה-API, מזיכרון קצר (keyUserCacheMs). כשל — בלי מזהה: לא מסננים, וזה בטוח, כי סנכרון של פריט
// שכבר זהה ב-Base44 לא כותב כלום.
const keyUserCache = { id: null, at: 0 };
export async function keyUserId(config = MONDAY_EVENTS, now = Date.now()) {
  if (keyUserCache.id && now - keyUserCache.at < config.keyUserCacheMs) return { id: keyUserCache.id, error: null };
  try {
    const user = await getKeyUser();
    if (!user?.id) return { id: null, error: "Monday לא החזיר משתמש" };
    Object.assign(keyUserCache, { id: String(user.id), at: now });
    return { id: keyUserCache.id, error: null };
  } catch (error) {
    return { id: null, error: errText(error) };
  }
}
export const resetKeyUserCache = () => Object.assign(keyUserCache, { id: null, at: 0 });

// התוצאה של פריט אחד, מהתוצאה של הרשומה שלו (syncRecords) או מהשורה שלו (syncBoard).
const STATUS_NOTE = {
  unchanged: "אין מה לסנכרן",
  not_on_board: "הפנייה לא שייכת לבורד הזה",
  not_created: "לא נמצא פריט מקושר לרשומה",
  not_attempted: "לא הספיק בזמן; ייקלט בסנכרון הבא",
};
function itemResult(base, r, labelsOf) {
  const status = r.status === "written" ? "synced" : r.status;
  const pulled = labelsOf(r.pulled);
  const pushed = labelsOf(r.pushed);
  const held = (r.held || []).map((h) => ({ field: h.field, label: h.label || h.field, reason: h.reason }));
  if (status === "failed") return { ...base, status, pulled, pushed, held, note: `הסנכרון נכשל: ${r.error || "שגיאה לא ידועה"}` };
  // הפריט סונכרן, חוץ מערך שלא נכתב ל-Monday (sync/unsent).
  const unsent = r.unsent ? ` · ${r.unsent}` : "";
  if (status === "synced" && !pulled.length && !pushed.length) return { ...base, status: "unchanged", pulled, pushed, held, note: `${STATUS_NOTE.unchanged}${unsent}` };
  if (status === "synced") {
    const parts = ["סונכרן"];
    if (pulled.length) parts.push(`ל-Base44: ${pulled.join(", ")}`);
    if (pushed.length) parts.push(`ל-Monday: ${pushed.join(", ")}`);
    return { ...base, status, pulled, pushed, held, note: `${parts.join(" · ")}${unsent}` };
  }
  return { ...base, status, pulled, pushed, held, note: `${STATUS_NOTE[status] || status}${unsent}` };
}

// התוצאה לכל פריט בבורד, מתוך מה שהליבה החזירה.
function itemResults(entry, itemIds, done) {
  const { t, key } = entry;
  const labelOf = new Map(t.spec.fields.map((f) => [f.field, f.label]));
  labelOf.set(GROUP_FIELD, "קבוצה");
  const labelsOf = (fields) => (fields || []).map((f) => labelOf.get(f) || f);
  const byRecord = new Map((done.res?.records || []).map((r) => [String(r.recordId), r]));
  const out = new Map();
  for (const itemId of itemIds) {
    // route: לקישור לעמוד הרשומה באפליקציה (כמו בעמודת הקישור ב-Monday).
    const base = { key, itemId, route: t.push.route || null };
    if (done.out.full) {
      // יותר מדי פריטים: נקרא הבורד כולו, ושורה חוזרת רק לפריט שהיה בו מה לעשות.
      const r = (done.res?.results || []).find((x) => String(x.itemId) === itemId);
      out.set(itemId, r ? itemResult({ ...base, recordId: String(r.recordId) }, r, labelsOf) : { ...base, status: "unchanged", note: `${STATUS_NOTE.unchanged} (נקרא הבורד כולו)` });
      continue;
    }
    const recordId = done.byItem.get(itemId) || null;
    if (!recordId) {
      // "סטטוס סנכרון" שנכתב לפריט הלא מקושר (החלטה 18), אם השתנה.
      const st = (done.unlinkedStatus?.results || []).find((x) => x.itemId === itemId && x.written);
      const missing = st?.missing?.length ? ` (חסר: ${st.missing.map((f) => (f === "name" ? "שם" : labelOf.get(f) || f)).join(", ")})` : "";
      out.set(itemId, { ...base, status: "unlinked", note: `הפריט לא מקושר לרשומה ב-Base44${st ? ` · סטטוס סנכרון: ${st.status}${missing}` : ""}` });
      continue;
    }
    const r = byRecord.get(recordId);
    if (!r) {
      out.set(itemId, { ...base, recordId, status: "unchanged", note: STATUS_NOTE.unchanged });
      continue;
    }
    // העתק של פריט מקושר (החלטה 2): הקישור שלו נותק בסנכרון הזה.
    if ((done.res?.copies || []).some((c) => String(c.itemId) === itemId && c.status === "unlinked")) {
      out.set(itemId, { ...base, recordId, status: "copy_unlinked", note: "העתק של פריט מקושר: הקישור שלו נותק, והוא לא מקושר" });
      continue;
    }
    // הרשומה מסונכרנת עם פריט אחר (למשל העתק של פריט, שהעתיק גם את הקישור): הפריט הזה לא סונכרן.
    if (r.itemId && String(r.itemId) !== itemId && r.status !== "failed") {
      out.set(itemId, { ...base, recordId, status: "other_item", note: "הרשומה מסונכרנת עם פריט אחר ב-Monday (שכפול?); הפריט הזה לא סונכרן" });
      continue;
    }
    out.set(itemId, itemResult({ ...base, recordId }, r, labelsOf));
  }
  return out;
}

// התוצאה להתראה אחת: התוצאה של הפריט, ואם השדה שהשתנה בהתראה מוחזק — גם הוא והסיבה.
function eventResult(entry, facts, found) {
  const result = found || { key: entry.key, itemId: facts.itemId, status: "failed", note: "הסנכרון נכשל: אין תוצאה לפריט" };
  const column = facts.type === "update_name" ? "name" : facts.columnId;
  const field = column ? entry.t.spec.fields.find((f) => f.col === column) : null;
  const hold = field ? (result.held || []).find((h) => h.field === field.field) : null;
  return hold ? { ...result, note: `${result.note} · ${hold.label} מוחזק: ${holdText(hold.reason)}` } : result;
}

// list: [{ facts }] לפי הסדר (facts מ-eventFacts, או null). מחזיר { outcomes: לכל התראה, summary }.
// started: זמן ההתחלה — ממנו נמדד תקציב הזמן של הסנכרון (כמו בכפתור).
export async function actOnEvents(service, list, { config = MONDAY_EVENTS, order = MONDAY_AUTO.order, started = Date.now(), ownUser = keyUserId } = {}) {
  const outcomes = list.map(() => null);
  const summary = { events: list.length, acted: 0, skipped: {}, items: 0, synced: 0, unchanged: 0, failed: 0, other: 0, toBase44: 0, toMonday: 0, propagated: 0, problems: [] };
  const skip = (i, reason) => {
    outcomes[i] = { status: "skipped", reason, note: SKIP_TEXT[reason] || reason };
    summary.skipped[reason] = (summary.skipped[reason] || 0) + 1;
  };
  const boards = eventBoards(config, order);
  // השבתה: ההתראה כבר ביומן, ואין סנכרון. מצב שלא נקרא — ממשיכים, והסנכרון עצמו נעצר ורושם את הסיבה.
  const pause = list.length ? await pauseState(service) : null;
  const candidates = [];
  list.forEach((ev, i) => {
    const d = eventDecision(ev?.facts, { boards, config });
    if (d.act && pause && isBoardPaused(pause, d.key)) skip(i, "paused");
    else if (d.act) candidates.push({ i, key: d.key, facts: ev.facts });
    else skip(i, d.reason);
  });

  // ההד של הכתיבה של הסנכרון: רק כשיש התראה שעברה את שאר הבדיקות, שואלים את Monday מי משתמש המפתח.
  let own = { id: null, error: null };
  if (config.ignoreOwnEvents && candidates.some((c) => c.facts.userId)) own = await ownUser(config);
  if (own.error) summary.problems.push(`משתמש מפתח ה-API לא נקרא, ולכן שינויים של הסנכרון לא סוננו: ${own.error}`);
  const todo = candidates.filter((c) => {
    if (!isOwnEvent(c.facts, own.id)) return true;
    skip(c.i, "own");
    return false;
  });
  summary.acted = todo.length;

  // לפי בורד, בסדר הבורדים (בורד שאחרים מקשרים אליו קודם); כל פריט פעם אחת.
  const entries = new Map([...boards.values()].map((b) => [b.key, b]));
  const writes = [];
  for (const key of order) {
    const group = todo.filter((c) => c.key === key);
    if (!group.length) continue;
    const entry = entries.get(key);
    const itemIds = [...new Set(group.map((c) => c.facts.itemId))];
    summary.items += itemIds.length;
    let results;
    try {
      const store = await openItemStore(service, key);
      const done = await syncChangedItems(service, entry.t, store, itemIds, { started, config: MONDAY_TICK });
      writes.push(...done.writes);
      results = itemResults(entry, itemIds, done);
    } catch (error) {
      const note = `הסנכרון נכשל: ${errText(error)}`;
      summary.problems.push(`${key}: ${errText(error)}`);
      results = new Map(itemIds.map((itemId) => [itemId, { key, itemId, status: "failed", note }]));
    }
    for (const r of results.values()) {
      if (r.status === "synced") summary.synced += 1;
      else if (r.status === "unchanged") summary.unchanged += 1;
      else if (r.status === "failed" || r.status === "not_attempted") summary.failed += 1;
      else summary.other += 1;
      summary.toBase44 += (r.pulled || []).length;
      summary.toMonday += (r.pushed || []).length;
    }
    for (const c of group) outcomes[c.i] = eventResult(entry, c.facts, results.get(c.facts.itemId));
  }

  // מה שנמשך ל-Base44 — גם לבורדים האחרים של אותן רשומות (Base44 → Monday בלבד, בלי יצירה).
  if (writes.length) {
    const prop = await propagateWrites(service, writes);
    summary.propagated = prop.propagated;
    if (prop.skipped) summary.problems.push(`${prop.skipped} שינויים לא הועברו לבורדים האחרים (יותר מדי בבת אחת); הסנכרון הבא ישלים`);
    for (const e of prop.errors || []) summary.problems.push(`העברה לבורדים האחרים: ${e}`);
  }
  return { outcomes, summary };
}

// הצלחה לדיווח (n8n): רק סנכרון שנכשל או שלא הספיק נחשב כשלון. דילוג (בורד, עמודה, ההד שלנו) הוא הצלחה.
export const outcomeOk = (o) => !o || !["failed", "not_attempted"].includes(o.status);
