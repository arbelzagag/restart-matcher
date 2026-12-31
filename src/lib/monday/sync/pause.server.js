// ── השבתת הסנכרון: קריאה ושמירה של המצב. רק מהשרת. הכללים ב-sync/pause. ──
// האחסון, כמו הגדרות העמודות: שורות בישות MondaySyncState, עם board_key שלא מתנגש בזיכרון הישן.
//   "_pause:all" / "_pause:<בורד>" — { v, on, at, by, name, log: [{ at, by, name, on }] }. אין שורה — פועל.
//   "_catchup:<בורד>"              — { v, pending, since, touchedAt }: אחרי הפעלה מחדש, עד שהסנכרון המלא הסתיים.
// שורה לכל בורד ולכל סוג, כדי שהשלמה שמסתיימת לא תדרוס השבתה שנשמרה באותו רגע.
import { MONDAY_SYNC, SYNC_BOARD_KEYS } from "@/lib/monday/sync/config";
import { MONDAY_PAUSE, PAUSED_TEXT, PAUSE_UNKNOWN_TEXT, isBoardPaused } from "@/lib/monday/sync/pause";

const PAUSE = "_pause:";
const CATCH_UP = "_catchup:";
export const PAUSE_SCOPES = [MONDAY_PAUSE.all, ...SYNC_BOARD_KEYS];
const KEYS = [...PAUSE_SCOPES.map((k) => PAUSE + k), ...SYNC_BOARD_KEYS.map((k) => CATCH_UP + k)];
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const errText = (error) => String(error?.message || error).slice(0, 200);
const entityOf = (service) => service.entities[MONDAY_SYNC.stateEntity];

function parse(row, flag) {
  try {
    const s = JSON.parse(row.state);
    return s?.v === 1 && typeof s[flag] === "boolean" ? s : null;
  } catch {
    return null;
  }
}

// { ok: true, scopes: { all|בורד: { on, at, by, name, log, rowId } }, catchUp: { בורד: { pending, since, touchedAt, rowId } } },
// או { ok: false, error }: הקריאה נכשלה, או ששורה לא תקינה.
export async function readPause(service) {
  try {
    const rows = rowsOf(await entityOf(service).filter({ board_key: { $in: KEYS } }, { limit: 200 }));
    const out = { ok: true, scopes: {}, catchUp: {} };
    // שתי שורות לאותו מפתח (שמירה כפולה במקביל): העדכנית קובעת.
    for (const row of [...rows].sort((a, b) => String(a.synced_at || "").localeCompare(String(b.synced_at || "")))) {
      const key = String(row.board_key);
      if (!KEYS.includes(key)) continue;
      const isPause = key.startsWith(PAUSE);
      const s = parse(row, isPause ? "on" : "pending");
      if (!s) return { ok: false, error: `מצב לא תקין: ${key}` };
      if (isPause) out.scopes[key.slice(PAUSE.length)] = { on: s.on, at: s.at || null, by: s.by || null, name: s.name || "", log: Array.isArray(s.log) ? s.log : [], rowId: row.id };
      else out.catchUp[key.slice(CATCH_UP.length)] = { pending: s.pending, since: s.since || null, touchedAt: s.touchedAt || null, rowId: row.id };
    }
    return out;
  } catch (error) {
    return { ok: false, error: errText(error) };
  }
}

const cache = { state: null, at: 0 };
export const resetPauseCache = () => Object.assign(cache, { state: null, at: 0 });

// המצב לסנכרון, מזיכרון קצר. לא נקרא ← המצב האחרון שידוע בתהליך הזה, ואם אין — null.
export async function pauseState(service, now = Date.now()) {
  if (cache.state && now - cache.at < MONDAY_PAUSE.cacheMs) return cache.state;
  const got = await readPause(service);
  if (got.ok) Object.assign(cache, { state: got, at: now });
  return cache.state;
}

const fail = (message, status) => Object.assign(new Error(message), { status });

// האם הבורד מושבת. מצב לא ידוע נחשב כשלון ולא "פועל": עדיף סנכרון שלא רץ (ומנוסה שוב) מסנכרון שרץ בזמן השבתה.
export async function isPaused(service, key) {
  const state = await pauseState(service);
  if (!state) throw fail(PAUSE_UNKNOWN_TEXT, 503);
  return isBoardPaused(state, key);
}

// לפעולות ידניות (כרטיסי הניהול): עוצר בשגיאה כשהבורד מושבת.
export async function assertRunning(service, key) {
  if (await isPaused(service, key)) throw fail(`${PAUSED_TEXT}. לא נכתב כלום`, 409);
}

async function writeRow(service, boardKey, rowId, state, at) {
  const data = { board_key: boardKey, state: JSON.stringify({ v: 1, ...state }), pairs: 0, synced_at: at };
  if (rowId) await entityOf(service).update(rowId, data);
  else await entityOf(service).create(data);
}

// השבתה (on: true) או הפעלה. actor: { id, name }. resumes: הבורדים שחוזרים לפעול ← מסומנים להשלמה לפני שההשבתה יורדת,
// כך שגם אם הדפדפן נסגר מיד אחרי, הריצה המתוזמנת משלימה אותם. המצב נקרא שוב אחרי השמירה.
export async function savePause(service, { scope, on, actor, resumes = () => [] }) {
  if (!PAUSE_SCOPES.includes(scope)) return { ok: false, error: "בורד לא מוכר" };
  const before = await readPause(service);
  if (!before.ok) return { ok: false, error: `המצב לא נקרא, ולכן לא נשמר כלום: ${before.error}` };
  const now = before.scopes[scope];
  if (Boolean(now?.on) === Boolean(on)) return { ok: true, unchanged: true, state: before };
  const at = new Date().toISOString();
  try {
    if (!on) for (const key of resumes(before)) await writeRow(service, CATCH_UP + key, before.catchUp[key]?.rowId, { pending: true, since: at, touchedAt: null }, at);
    const who = { at, by: actor?.id || null, name: actor?.name || "", on: Boolean(on) };
    await writeRow(service, PAUSE + scope, now?.rowId, { ...who, log: [who, ...(now?.log || [])].slice(0, MONDAY_PAUSE.logMax) }, at);
  } catch (error) {
    return { ok: false, error: errText(error) };
  } finally {
    resetPauseCache();
  }
  const after = await readPause(service);
  if (!after.ok || Boolean(after.scopes[scope]?.on) !== Boolean(on)) return { ok: false, error: "השמירה לא נקלטה. כדאי לרענן ולנסות שוב" };
  return { ok: true, state: after };
}

// סימון צעד בהשלמה: עדיין רצה (pending: true, עם זמן הצעד), או הסתיימה. since: רק אם זו עדיין אותה הפעלה —
// השבתה והפעלה נוספות בזמן ההשלמה פותחות השלמה חדשה, והיא לא נסגרת בגלל הקודמת.
export async function markCatchUp(service, key, { since, pending }) {
  const state = await readPause(service);
  if (!state.ok) return false;
  const row = state.catchUp[key];
  if (!row?.pending || row.since !== since) return false;
  const at = new Date().toISOString();
  await writeRow(service, CATCH_UP + key, row.rowId, { pending, since, touchedAt: at }, at);
  resetPauseCache();
  return true;
}
