// ── תפיסה לפני יצירת פריט ב-Monday (30.12): רק סנכרון אחד יוצר פריט לרשומה. ──
// הבאג: פתיחת פנייה שומרת כמה רשומות בבקשות נפרדות, וכל אחת מפעילה סנכרון (אולי בתהליך אחר של השרת).
// שניהם קראו את הבורד לפני שהפריט נוצר, ולכן שניהם יצרו (#1191, #1135).
// הסימן: שורה ב-MondaySyncItem עם board_key "_create:<בורד>" (כמו "_tick" ו-"_poll"), כך שקריאות הזיכרון של הבורד לא רואות אותה.
// הסדר: בדיקה שאין תפיסה טרייה ← רישום ← המתנה קצרה ← קריאה חוזרת. כמה תפיסות באותו רגע — המוקדמת זוכה.
// אחרי היצירה השורה נשארת עם מזהה הפריט עד staleMs: מי שקרא את הבורד לפני היצירה מקבל את הפריט במקום ליצור עוד אחד.
import { MONDAY_SYNC } from "@/lib/monday/sync/config";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const claimKey = (boardKey) => `_create:${boardKey}`;
const entityOf = (service) => service.entities[MONDAY_SYNC.itemEntity];
const LIMIT = 500;

function infoOf(row) {
  try {
    return JSON.parse(row.memory) || {};
  } catch {
    return {};
  }
}
const isFresh = (row, now) => now - (Date.parse(row.synced_at || "") || 0) < MONDAY_SYNC.createClaim.staleMs;
// מי זוכה: שורה שכבר יש לה פריט; אחרת — המוקדמת, לפי זמן היצירה שהמסד רשם.
const order = (a, b) =>
  Number(Boolean(b.item_id)) - Number(Boolean(a.item_id)) ||
  String(a.created_date || a.synced_at).localeCompare(String(b.created_date || b.synced_at)) ||
  String(a.id).localeCompare(String(b.id));
const drop = (E, rows) => Promise.all(rows.map((r) => E.delete(r.id).catch(() => null)));

// מחזיר { mine: Set(רשומות שמותר ליצור להן), created(), release(), finish() }. רשומה שלא ב-mine — סנכרון אחר יוצר אותה.
export async function claimCreates(service, boardKey, recordIds) {
  const E = entityOf(service);
  const key = claimKey(boardKey);
  const token = crypto.randomUUID();
  const ids = [...new Set(recordIds.map(String))];
  const rows = new Map();

  const before = rowsOf(await E.filter({ board_key: key }, { limit: LIMIT }));
  const now = Date.now();
  await drop(E, before.filter((r) => !isFresh(r, now)));
  const taken = new Set(before.filter((r) => isFresh(r, now)).map((r) => String(r.record_id)));
  const open = ids.filter((id) => !taken.has(id));

  if (open.length) {
    const synced_at = new Date(now).toISOString();
    const list = open.map((record_id) => ({ board_key: key, record_id, synced_at, memory: JSON.stringify({ by: token }) }));
    if (list.length === 1) await E.create(list[0]);
    else await E.bulkCreate(list);
    // ההמתנה: תפיסה שנרשמה באותו רגע בתהליך אחר תיראה בקריאה החוזרת אצל שניהם.
    await sleep(MONDAY_SYNC.createClaim.settleMs);
    const again = rowsOf(await E.filter({ board_key: key, record_id: { $in: open } }, { limit: LIMIT }));
    const at = Date.now();
    const losers = [];
    for (const id of open) {
      const all = again.filter((r) => String(r.record_id) === id && isFresh(r, at)).sort(order);
      const own = all.find((r) => infoOf(r).by === token);
      if (own && all[0] === own) rows.set(id, own);
      else if (own) losers.push(own);
    }
    await drop(E, losers);
  }

  return {
    mine: new Set(rows.keys()),
    // הפריט נוצר: המזהה נרשם מיד, גם אם ההמשך ייכשל.
    created: async (id, itemId) => {
      const row = rows.get(String(id));
      if (!row) return;
      row.item_id = String(itemId);
      await E.update(row.id, { item_id: row.item_id }).catch(() => null);
    },
    // לא נוצר פריט (שגיאה, או שלא הספיק): התפיסה משתחררת, כדי שהניסיון הבא לא יחכה.
    release: async (id) => {
      const row = rows.get(String(id));
      if (!row || row.item_id) return;
      rows.delete(String(id));
      await drop(E, [row]);
    },
    // הזיכרון של הזוגות נשמר: מי שמחכה יכול להמשיך.
    finish: async () => {
      for (const row of rows.values()) if (row.item_id) await E.update(row.id, { memory: JSON.stringify({ by: token, done: true }) }).catch(() => null);
    },
  };
}

// סנכרון אחר יוצר את הרשומות האלה: מחכים שיסיים. מחזיר Map(רשומה ← מזהה הפריט). רשומה שלא נוצר לה פריט — חסרה.
export async function waitForCreates(service, boardKey, recordIds) {
  const { waitMs, pollMs } = MONDAY_SYNC.createClaim;
  const ids = [...new Set(recordIds.map(String))];
  const until = Date.now() + waitMs;
  for (;;) {
    const rows = rowsOf(await entityOf(service).filter({ board_key: claimKey(boardKey), record_id: { $in: ids } }, { limit: LIMIT }));
    const at = Date.now();
    const best = ids.map((id) => rows.filter((r) => String(r.record_id) === id && isFresh(r, at)).sort(order)[0]).filter(Boolean);
    if (best.every((r) => r.item_id && infoOf(r).done) || at >= until) return new Map(best.filter((r) => r.item_id).map((r) => [String(r.record_id), String(r.item_id)]));
    await sleep(pollMs);
  }
}

// פריט קיים שמקושר עכשיו לרשומה ("צור באפליקציה"): נרשם כאילו כבר נוצר, כדי שסנכרון מקביל לא ייצור פריט נוסף.
export async function reserveItem(service, boardKey, recordId, itemId) {
  const E = entityOf(service);
  const row = await E.create({ board_key: claimKey(boardKey), record_id: String(recordId), item_id: String(itemId), synced_at: new Date().toISOString(), memory: "{}" });
  return {
    finish: () => E.update(row.id, { memory: JSON.stringify({ done: true }) }).catch(() => null),
    release: () => drop(E, [row]),
  };
}
