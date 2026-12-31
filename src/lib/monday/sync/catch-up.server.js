// ── הפעלה מחדש אחרי השבתה: מה עומד להשתנות (קריאה בלבד), וההשלמה עצמה. רק מהשרת. הכללים: sync/pause. ──
// ההשלמה: סנכרון מלא של כל בורד שחזר לפעול, בשני הכיוונים וכולל יצירת פריטים. בורד גדול מושלם בכמה צעדים.
// מי מריץ: הדפדפן שלחץ "הפעלה", מיד. אם הוא נסגר באמצע — הריצה המתוזמנת ממשיכה מאותו מקום (runCatchUps).
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { readLinkedItems } from "@/lib/monday/push/linked.server";
import { pushPlan } from "@/lib/monday/push/plan";
import { fieldValue } from "@/lib/monday/push/values";
import { propagateWrites } from "@/lib/monday/sync/auto.server";
import { MONDAY_AUTO, SYNC_BOARD_KEYS } from "@/lib/monday/sync/config";
import { ROUTINE_HOLDS } from "@/lib/monday/sync/hold-text";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { MONDAY_PAUSE, isBoardPaused, resumedBoards } from "@/lib/monday/sync/pause";
import { isPaused, markCatchUp, readPause, savePause } from "@/lib/monday/sync/pause.server";
import { STATUS_FIELD } from "@/lib/monday/sync/plan";
import { linksOf, relinkAfter } from "@/lib/monday/sync/relink.server";
import { columnSetup, planSync, syncBoard, syncSetup } from "@/lib/monday/sync/run.server";
import { steadyService } from "@/lib/monday/sync/steady.server";
import { isUnsent } from "@/lib/monday/sync/unsent";

const errText = (error) => String(error?.message || error).slice(0, 300);

// הבורדים שפתוחים לסנכרון, לפי סדר הסנכרון (בורד שאחרים מקשרים אליו קודם).
export const openBoards = () =>
  MONDAY_AUTO.order.filter((key) => {
    try {
      return SYNC_BOARD_KEYS.includes(key) && Boolean(syncSetup(key));
    } catch {
      return false;
    }
  });

export function resumes(state, scope) {
  const order = openBoards();
  return resumedBoards(state, scope, { order, links: Object.fromEntries(order.map((k) => [k, linksOf(k)])) });
}

export const setPause = (service, { scope, on, actor }) => savePause(steadyService(service), { scope, on, actor, resumes: (state) => resumes(state, scope) });

// ערך שהכתיבה תדלג עליו (למשל קישור ללקוח שאין לו פריט) עובר מ"ישתנה" ל"לא יכול לעבור", יחד עם חזרת הסטטוס ל"מסונכרן".
async function holdUnsent(t, rows, report, ctx) {
  const fieldOf = new Map(t.spec.fields.filter((f) => f.type === "board_relation" || !f.pushValue).map((f) => [f.field, f]));
  const asked = [...new Set(rows.flatMap((r) => r.push.filter((p) => !p.clear).map((p) => p.field)))].map((k) => fieldOf.get(k)).filter(Boolean);
  if (!asked.length) return;
  const linkedItems = await readLinkedItems(t.spec, asked);
  const records = new Map((report.source?.base44Records || []).map((r) => [String(r.id), r]));
  for (const row of rows) {
    const record = records.get(String(row.recordId));
    const reasonOf = (p) => (record && !p.clear && fieldOf.has(p.field) ? fieldValue(fieldOf.get(p.field), record, { ...ctx, linkedItems }, p.monday).skip : null);
    const out = row.push.map((p) => ({ p, reason: reasonOf(p) })).filter(({ reason }) => isUnsent({ reason }));
    if (!out.length) continue;
    const skip = new Set(out.map(({ p }) => p));
    row.push = row.push.filter((p) => !skip.has(p) && p.field !== STATUS_FIELD);
    row.hold = [...row.hold, ...out.map(({ p, reason }) => ({ field: p.field, label: p.label, monday: p.monday, base44: p.base44, reason }))];
  }
}

// מה סנכרון מלא של הבורד ישנה עכשיו, ומה הוא לא יכול להעביר ולמה. קריאה בלבד, גם כשהבורד מושבת.
// הערכים הם כמו בתצוגה המקדימה של כרטיס הסנכרון (פרטי בנק לא יוצאים: הדוח מחליף אותם).
export async function boardCheck(service0, key, { rowsMax = 100 } = {}) {
  const service = steadyService(service0);
  const t = await columnSetup(service, key);
  const store = await openItemStore(service, key);
  const { plan, report, ctx, truncated } = await planSync(service, t, store.memory, { ttlMs: MONDAY_AUTO.structureCacheMs });
  await holdUnsent(t, plan.rows, report, ctx);
  const side = (list) => list.map((f) => ({ label: f.label, monday: f.monday, base44: f.base44, conflict: Boolean(f.conflict), message: f.message || null }));
  const rows = plan.rows.filter((r) => r.push.length || r.pull.length);
  // כמו ב-syncBoard: רשומה שהיה לה פריט והוא כבר לא מקושר (נמחק ב-Monday?) לא נוצרת מחדש.
  const linked = new Set([...plan.states.values()].map((s) => s.recordId));
  const had = new Set([...(store.memory?.values() || [])].map((m) => m.r).filter((r) => !linked.has(r)));
  const missing = pushPlan({ report, spec: t.spec }).rows.filter((r) => r.kind === "create" && r.status === "ready");
  const creates = missing.filter((r) => !had.has(r.recordId));
  const held = plan.rows.flatMap((r) => r.hold.filter((h) => !ROUTINE_HOLDS.has(h.reason)).map((h) => ({ recordId: r.recordId, itemId: r.itemId, name: r.name, label: h.label, reason: h.reason, message: h.message || null })));
  return {
    board: key,
    name: MONDAY_BOARD_NAMES[key] || key,
    boardId: t.push.boardId,
    route: t.push.route,
    truncated: Boolean(truncated?.monday || truncated?.base44),
    toMonday: rows.filter((r) => r.push.length).length,
    toBase44: rows.filter((r) => r.pull.length).length,
    rows: rows.slice(0, rowsMax).map((r) => ({ itemId: r.itemId, recordId: r.recordId, name: r.name, push: side(r.push), pull: side(r.pull) })),
    rowsTotal: rows.length,
    creates: creates.slice(0, rowsMax).map((r) => ({ recordId: r.recordId, name: r.name })),
    createsTotal: creates.length,
    // פריט שנמחק ב-Monday: הרשומה נשארת ב-Base44, ולא נוצר לה פריט חדש.
    lost: missing.filter((r) => had.has(r.recordId)).map((r) => ({ recordId: r.recordId, name: r.name })).slice(0, rowsMax),
    held: held.slice(0, rowsMax),
    heldTotal: held.length,
  };
}

// צעד אחד בהשלמה של בורד. בורד ששוב מושבת — אין צעד: ההפעלה הבאה תפתח השלמה חדשה.
// רשומה שנכשלת לא עוצרת: השגיאה נרשמת לה, והיא מופיעה ב"מצב ובעיות" ומנוסה שוב כרגיל.
export async function catchUpStep(service0, key, { origin = null } = {}) {
  const service = steadyService(service0);
  const state = await readPause(service);
  if (!state.ok) throw Object.assign(new Error(`המצב לא נקרא: ${state.error}`), { status: 503 });
  const row = state.catchUp[key];
  if (!row?.pending || isBoardPaused(state, key)) return { board: key, done: true, stop: true, skipped: true };
  const { since } = row;
  await markCatchUp(service, key, { since, pending: true });
  const res = await syncBoard(service, key, { creates: true, origin, keepGoing: true });
  if (res.paused) return { board: key, done: true, stop: true, skipped: true };
  const propagation = await propagateWrites(service, (res.results || []).flatMap((r) => r.writes || []));
  const created = res.created?.results || [];
  const count = (list, status) => list.filter((r) => r.status === status).length;
  const made = count(created, "created");
  // פריטים בבורדים שכבר הושלמו וחיכו לפריטים שנוצרו עכשיו (למשל לקוח חדש שאיש הקשר שלו נוצר אחריו).
  const healed = made ? await relinkAfter(service, key) : new Map();
  // שורה שבה רק קישור חסר מנוסה בכל צעד ולא משנה כלום: לא נספרת כעדכון.
  const updated = (res.results || []).filter((r) => r.status === "written" && (r.pushed?.length || r.pulled?.length)).length;
  // מה שעוד לא נוסה: שורות שלא הספיקו, ופריטים שמחכים ליצירה. מה שנכשל לא נספר — הוא רשום כשגיאה ומנוסה בנפרד.
  const left = count(res.results, "not_attempted") + Math.max(0, (res.created?.waiting || 0) - made - count(created, "failed"));
  // היצירה כולה לא רצה (למשל עמודה חסרה בבורד): ההשלמה נשארת פתוחה, והריצה המתוזמנת מנסה שוב.
  const blocked = res.created?.error || null;
  const done = !left && !blocked;
  if (done) await markCatchUp(service, key, { since, pending: false });
  return {
    board: key,
    done,
    // אין טעם בצעד נוסף מיד: הסתיים, נעצר, או שלא התקדם. מה שנשאר — בריצה המתוזמנת.
    stop: done || Boolean(blocked) || !(updated || made) || (await isPaused(service, key)),
    updated,
    created: made,
    failed: count(res.results, "failed") + count(created, "failed") + res.extraErrors.length,
    // סונכרנו, חוץ מערך שלא נכתב ל-Monday (sync/unsent). כל צעד קורא את כל הבורד, ולכן זה המספר המלא.
    unsent: res.unsent.length,
    healed: Object.fromEntries([...healed].map(([other, ids]) => [other, ids.size])),
    left,
    error: blocked || propagation.errors[0] || null,
  };
}

// מהריצה המתוזמנת: בורדים שעוד מחכים להשלמה, ושאף דפדפן לא משלים עכשיו. הצעד הראשון תמיד רץ.
export async function runCatchUps(service, { now = Date.now(), config = MONDAY_PAUSE } = {}) {
  const state = await readPause(service);
  if (!state.ok) return { steps: [], error: state.error };
  const due = openBoards().filter((key) => {
    const row = state.catchUp[key];
    return row?.pending && !isBoardPaused(state, key) && now - (Date.parse(row.touchedAt || row.since || "") || 0) >= config.leaseMs;
  });
  const steps = [];
  for (const key of due) {
    if (steps.length && Date.now() - now >= config.tickBudgetMs) break;
    steps.push(await catchUpStep(service, key).catch((error) => ({ board: key, done: false, error: errText(error) })));
  }
  return { steps };
}
