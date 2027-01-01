// ── זיכרון הסנכרון לכל זוג: שורה בישות MondaySyncItem לכל פריט ↔ רשומה. נקרא ונכתב רק מהשרת. ──
// כל שורה: הבורד, הרשומה ב-Base44, הפריט ב-Monday, טביעות השדות מהסנכרון האחרון (memory), ושגיאה אחרונה אם הייתה.
// סנכרון של זוג אחד כותב רק את השורה שלו, ולכן שמירות במקביל לא דורסות זו את זו.
// זוג שעוד אין לו שורה נקרא מהזיכרון הישן (MondaySyncState, לכל בורד), אם הוא קיים. הזיכרון הישן לא נכתב יותר,
// חוץ ממצב אחד: הישות החדשה לא קיימת (לפני שהבילדר יצר אותה) — אז הסנכרון בכפתור שומר כמו קודם (legacyOnly).
// זה לא נתון עסקי (לא בסכמה), ולכן נכתב ישירות ולא דרך saveRecord.
import { MONDAY_SYNC } from "@/lib/monday/sync/config";
import { loadMemory } from "@/lib/monday/sync/state.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const errorText = (error) => String(error?.message || error).slice(0, 300);
const BULK = 200;

// טביעות השדות של זוג: { שדה: [טביעה ב-Monday, טביעה ב-Base44] }. טקסט לא תקין ← {}.
export function decodeItemMemory(text) {
  let raw;
  try {
    raw = typeof text === "string" ? JSON.parse(text) : text;
  } catch {
    return {};
  }
  if (!raw || raw.v !== 1 || !raw.f || typeof raw.f !== "object") return {};
  const out = {};
  for (const [field, pair] of Object.entries(raw.f)) {
    if (Array.isArray(pair) && pair.length === 2 && pair.every((x) => typeof x === "string")) out[field] = pair;
  }
  return out;
}
export const encodeItemMemory = (f) => JSON.stringify({ v: 1, f: Object.fromEntries(Object.keys(f || {}).sort().map((k) => [k, f[k]])) });

// לכל פריט — השורה העדכנית שלו (synced_at). שורות נוספות לאותו פריט (שמירה כפולה במקביל) נרשמות כעודפות.
function indexRows(rows) {
  const byItem = new Map();
  const extra = [];
  const byRecord = new Map();
  const newest = (a, b) => (String(a.synced_at || a.error_at || "") >= String(b.synced_at || b.error_at || "") ? a : b);
  for (const row of rows) {
    const item = String(row.item_id || "");
    // שורה שלא סונכרנה אף פעם (בלי synced_at) היא שורת שגיאה בלבד, גם כשיש בה פריט: למשל פריט תואם שעוד לא מקושר.
    // היא לא זוג מקושר — אחרת הסנכרון הבא חושב שהקישור אבד ("נמחק"), ולא נוצר פריט (באג 29.12).
    if (!item || !row.synced_at) {
      // רשומה שעוד אין לה פריט מקושר (יצירה שנכשלה, פריט תואם לא מקושר): רק השגיאה. כמה שורות — נשארת העדכנית.
      const record = String(row.record_id);
      const prev = byRecord.get(record);
      const keep = prev ? newest(prev, row) : row;
      if (prev) extra.push(keep === prev ? row : prev);
      byRecord.set(record, keep);
      continue;
    }
    const prev = byItem.get(item);
    if (!prev) byItem.set(item, row);
    else {
      const keep = newest(prev, row);
      extra.push(keep === prev ? row : prev);
      byItem.set(item, keep);
    }
  }
  return { byItem, byRecord, extra };
}

// פתיחת הזיכרון של בורד. recordIds: רק השורות של הרשומות האלה (סנכרון בשמירה). בלי — כל הבורד.
// memory: Map(פריט ← { r: רשומה, f: טביעות }), או null כשאין שום זיכרון זמין.
export async function openItemStore(service, boardKey, { recordIds = null } = {}, config = MONDAY_SYNC) {
  const E = service.entities[config.itemEntity];
  let rows = null;
  let error = null;
  try {
    const query = recordIds ? { board_key: boardKey, record_id: { $in: recordIds.map(String) } } : { board_key: boardKey };
    rows = rowsOf(await E.filter(query, { limit: config.itemRowsMax }));
    if (rows.length >= config.itemRowsMax) {
      rows = null;
      error = "יותר מדי שורות זיכרון לבורד הזה";
    }
  } catch (e) {
    error = errorText(e);
  }
  const itemsReady = rows !== null;
  // הזיכרון הישן: לזוגות שעוד אין להם שורה. אם גם הוא לא זמין, ממשיכים בלי.
  const legacy = await loadMemory(service, boardKey, config).catch((e) => ({ available: false, error: errorText(e) }));
  const index = indexRows(rows || []);
  let memory = null;
  if (itemsReady || legacy.available) {
    memory = new Map(legacy.available ? legacy.memory : []);
    for (const [item, row] of index.byItem) memory.set(item, { r: String(row.record_id), f: decodeItemMemory(row.memory) });
  }
  return {
    boardKey,
    config,
    // ready: אפשר לכתוב שורות לכל זוג. legacyOnly: הישות החדשה לא קיימת, והזיכרון הישן זמין.
    ready: itemsReady,
    // גם זיכרון ישן שנשמר חלקית (repairable): השמירה הבאה בכפתור מתקנת אותו, כמו קודם.
    legacyOnly: !itemsReady && Boolean(legacy.available || legacy.repairable),
    legacy,
    rows: rows || [],
    ...index,
    memory,
    error: itemsReady ? null : error,
  };
}

// כמה מכל סוג, לתצוגה.
export const storeOut = (store) => ({
  available: Boolean(store.memory),
  ready: store.ready,
  legacyOnly: store.legacyOnly,
  repairable: !store.memory && Boolean(store.legacy?.repairable),
  pairs: store.memory?.size ?? 0,
  rows: store.byItem.size,
  legacyPairs: store.legacy?.available ? store.legacy.memory.size : 0,
  parts: store.legacy?.parts || 0,
  syncedAt: store.legacy?.syncedAt || null,
  error: store.error || (store.memory ? null : store.legacy?.error || null),
});

async function bulk(E, method, list) {
  if (!list.length) return;
  if (typeof E[method] === "function") {
    for (let i = 0; i < list.length; i += BULK) await E[method](list.slice(i, i + BULK));
    return;
  }
  // בלי פעולה מרוכזת: אחת אחת.
  for (const data of list) {
    if (method === "bulkCreate") await E.create(data);
    else {
      const { id, ...rest } = data;
      await E.update(id, rest);
    }
  }
}

// שמירת הזיכרון של זוגות. entries: [{ itemId, recordId, f, error }]. נכתבות רק שורות שהשתנו; שגיאה קודמת נמחקת.
// error: הזוג סונכרן, אבל יש בו ערך שלא נכתב ל-Monday (sync/unsent). נשמר עם זמן הניסיון, כמו כל שגיאה.
// skipSince: לא נוגעים בשורה שנכתבה אחרי הזמן הזה (סנכרון אחר של אותו זוג סיים בינתיים, והזיכרון שלו עדכני יותר).
export async function saveItemMemory(service, store, entries, { skipSince = null } = {}) {
  if (!store.ready) return { saved: false, reason: store.legacyOnly ? "legacy_only" : "unavailable" };
  const E = service.entities[store.config.itemEntity];
  let fresh = null;
  if (skipSince) {
    // קריאה חוזרת של השורות רגע לפני הכתיבה: מה שנכתב אחרי skipSince לא נדרס.
    const again = await openItemStore(service, store.boardKey, {}, store.config).catch(() => null);
    if (!again?.ready) return { saved: false, reason: "reread_failed" };
    fresh = again;
  }
  const now = new Date().toISOString();
  const creates = [];
  const updates = [];
  let skipped = 0;
  const src = fresh || store;
  // שורת שגיאה בלי פריט (למשל יצירה שנכשלה) לרשומה שיש לה עכשיו שורה של פריט — נמחקת.
  const orphans = [];
  for (const { itemId, recordId, f, error = null } of entries) {
    const item = String(itemId);
    const record = String(recordId);
    const byItem = src.byItem.get(item) || null;
    const loose = src.byRecord.get(record) || null;
    const row = byItem || loose;
    if (byItem && loose) orphans.push(loose);
    if (row && skipSince && String(row.synced_at || "") > skipSince) {
      skipped += 1;
      continue;
    }
    const memory = encodeItemMemory(f);
    const data = { board_key: store.boardKey, item_id: item, record_id: record, memory, synced_at: now, last_error: error ? String(error).slice(0, 500) : null, error_at: error ? now : null };
    if (!row) creates.push(data);
    else if (row.memory !== memory || String(row.record_id) !== record || String(row.item_id || "") !== item || row.last_error || error || !row.synced_at)
      updates.push({ id: row.id, ...data });
  }
  try {
    await bulk(E, "bulkCreate", creates);
    await bulk(E, "bulkUpdate", updates);
  } catch (error) {
    return { saved: false, reason: "error", error: errorText(error) };
  }
  // שורות כפולות לאותו פריט: מחיקה. כשל במחיקה לא חוסם — תמיד נקראת השורה העדכנית.
  let removed = 0;
  for (const row of [...src.extra, ...orphans]) {
    await E.delete(row.id).then(() => removed++).catch(() => null);
  }
  return { saved: true, created: creates.length, updated: updates.length, unchanged: entries.length - creates.length - updates.length - skipped, skipped, removed };
}

// שגיאה בסנכרון של רשומה: נשמרת בשורה של הזוג (או בשורה בלי פריט, כשאין פריט), בלי לגעת בזיכרון.
export async function saveItemError(service, store, { recordId, itemId = null, error }) {
  if (!store.ready) return false;
  const E = service.entities[store.config.itemEntity];
  const row = (itemId && store.byItem.get(String(itemId))) || store.byRecord.get(String(recordId)) || null;
  const data = { last_error: String(error || "שגיאה").slice(0, 500), error_at: new Date().toISOString() };
  try {
    if (row) await E.update(row.id, data);
    else await E.create({ board_key: store.boardKey, record_id: String(recordId), item_id: itemId ? String(itemId) : null, ...data });
    return true;
  } catch {
    return false;
  }
}

// השגיאה של רשומה יורדת בלי סנכרון (הרשומה נמחקה ב-Base44). הזיכרון של הזוג לא משתנה.
export async function clearItemError(service, boardKey, recordId, config = MONDAY_SYNC) {
  const E = service.entities[config.itemEntity];
  const rows = rowsOf(await E.filter({ board_key: boardKey, record_id: String(recordId) }, { limit: 50 }));
  for (const row of rows) if (row.last_error) await E.update(row.id, { last_error: null, error_at: null });
}

// שגיאות פתוחות, לתצוגה ליד הכפתור: לכל בורד — כמה, והאחרונות.
export async function openErrors(service, boardKeys, config = MONDAY_SYNC) {
  const out = {};
  for (const key of boardKeys) {
    try {
      const rows = rowsOf(await service.entities[config.itemEntity].filter({ board_key: key }, { limit: config.itemRowsMax }));
      const bad = rows.filter((r) => r.last_error).sort((a, b) => (String(a.error_at) < String(b.error_at) ? 1 : -1));
      out[key] = { count: bad.length, recent: bad.slice(0, 5).map((r) => ({ recordId: String(r.record_id), itemId: r.item_id ? String(r.item_id) : null, error: r.last_error, at: r.error_at })) };
    } catch {
      out[key] = { count: 0, recent: [], unavailable: true };
    }
  }
  return out;
}
