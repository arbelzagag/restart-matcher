// ── הגדרות העמודות של הסנכרון: קריאה ושמירה. רק מהשרת. הלוגיקה והרשימה ב-sync/columns. ──
// האחסון: שורה לכל עמודה בישות MondaySyncState, עם board_key "_column:<בורד>.<שדה>" (לא מתנגש בזיכרון הישן, שנקרא לפי שם בורד).
// state: { v, open, clear, log: [{ at, by, name, open, clear }] }. אין שורה — העמודה חסומה (ברירת המחדל).
// כל האחסון בקובץ הזה בלבד, כדי שאפשר יהיה להעביר אותו לטבלאות של פאנל ההגדרות (AppSetting, SettingChange) בלי לגעת בסנכרון.
import { MONDAY_SYNC } from "@/lib/monday/sync/config";
import { MONDAY_COLUMNS, columnKey, isOpenable, openableKeys } from "@/lib/monday/sync/columns";

const PREFIX = "_column:";
const LIMIT = 200;
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const errText = (error) => String(error?.message || error).slice(0, 200);
const entityOf = (service) => service.entities[MONDAY_SYNC.stateEntity];

function parse(row) {
  try {
    const s = JSON.parse(row.state);
    return s?.v === 1 && typeof s.open === "boolean" ? s : null;
  } catch {
    return null;
  }
}

// { ok: true, columns: { "בורד.שדה": { open, clear, log, rowId } } }, או { ok: false, error } כשהקריאה נכשלה או ששורה לא תקינה.
// כשלון לא נחשב "חסום": הסנכרון משהה את העמודות שאפשר לפתוח, כדי לא לדרוס בהן עריכות.
export async function readColumns(service) {
  const keys = openableKeys();
  try {
    const rows = rowsOf(await entityOf(service).filter({ board_key: { $in: keys.map((k) => PREFIX + k) } }, { limit: LIMIT }));
    const columns = {};
    for (const row of [...rows].sort((a, b) => String(a.synced_at || "").localeCompare(String(b.synced_at || "")))) {
      const key = String(row.board_key).slice(PREFIX.length);
      if (!keys.includes(key)) continue;
      const s = parse(row);
      if (!s) return { ok: false, error: `הגדרה לא תקינה: ${key}` };
      // שתי שורות לאותה עמודה (שמירה כפולה במקביל): העדכנית קובעת.
      columns[key] = { open: s.open, clear: s.open && s.clear === true, log: Array.isArray(s.log) ? s.log : [], rowId: row.id };
    }
    return { ok: true, columns };
  } catch (error) {
    return { ok: false, error: errText(error) };
  }
}

const cache = { columns: null, at: 0 };
export const resetColumnsCache = () => Object.assign(cache, { columns: null, at: 0 });

// ההגדרות לסנכרון, מזיכרון קצר. null — לא נקראו.
export async function columnSettings(service, now = Date.now()) {
  if (cache.columns && now - cache.at < MONDAY_COLUMNS.cacheMs) return cache.columns;
  const got = await readColumns(service);
  if (!got.ok) return null;
  Object.assign(cache, { columns: got.columns, at: now });
  return got.columns;
}

// שמירה של עמודה אחת, ובדיקה שהיא נשמרה. actor: { id, name }.
// beforeOpen: רץ לפני פתיחה של עמודה חסומה (שמירת נקודת המוצא של הבורד). אם הוא נכשל — העמודה לא נפתחת.
export async function saveColumn(service, { board, field, open, clear = false, actor, beforeOpen = null }) {
  if (!isOpenable(board, field)) return { ok: false, error: "העמודה הזו נעולה: היא משתנה רק ב-Base44" };
  const key = columnKey(board, field);
  const before = await readColumns(service);
  if (!before.ok) return { ok: false, error: `ההגדרות לא נקראו, ולכן לא נשמר כלום: ${before.error}` };
  const now = before.columns[key] || { open: false, clear: false, log: [], rowId: null };
  const next = { open: Boolean(open), clear: Boolean(open && clear) };
  if (now.open === next.open && now.clear === next.clear) return { ok: true, unchanged: true, columns: before.columns };
  try {
    if (next.open && !now.open) await beforeOpen?.();
    const at = new Date().toISOString();
    const log = [{ at, by: actor?.id || null, name: actor?.name || "", ...next }, ...now.log].slice(0, MONDAY_COLUMNS.logMax);
    const data = { board_key: PREFIX + key, state: JSON.stringify({ v: 1, ...next, log }), pairs: 0, synced_at: at };
    if (now.rowId) await entityOf(service).update(now.rowId, data);
    else await entityOf(service).create(data);
  } catch (error) {
    return { ok: false, error: errText(error) };
  } finally {
    resetColumnsCache();
  }
  const after = await readColumns(service);
  const saved = after.ok ? after.columns[key] : null;
  if (!saved || saved.open !== next.open || saved.clear !== next.clear) return { ok: false, error: "השמירה לא נקלטה. כדאי לרענן ולנסות שוב" };
  return { ok: true, columns: after.columns };
}
