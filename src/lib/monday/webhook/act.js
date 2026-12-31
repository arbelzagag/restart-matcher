// ── התראה מ-Monday ← האם להפעיל סנכרון של הפריט, ולמה לא. טהור: בלי רשת ובלי מסד, כדי שאפשר לבדוק. ──
// ההתראה היא "פעמון": משתמשים רק במזהים שבה (בורד, פריט, עמודה, סוג, משתמש). הערכים נקראים מחדש מ-Monday בסנכרון,
// ולכן התראה כפולה, מאוחרת או בסדר הפוך לא משנה את התוצאה.

const idText = (v) => (v === undefined || v === null || v === "" ? null : String(v).slice(0, 100));

// המזהים מההתראה. מזהה הפריט: pulseId (שינוי עמודה, שם, העברה, יצירה) או itemId (ארכוב, מחיקה, שחזור).
export function eventFacts(payload) {
  const e = payload?.event && typeof payload.event === "object" ? payload.event : null;
  if (!e) return null;
  return {
    type: idText(e.type),
    boardId: idText(e.boardId),
    itemId: idText(e.pulseId ?? e.itemId),
    columnId: idText(e.columnId),
    userId: idText(e.userId),
  };
}

// העמודות שהסנכרון קורא בבורד: עמודת הקישור, וכל שדה שמשתתף בסנכרון. create_only (נכתב רק ביצירת פריט)
// ו-undecided (עוד לא הוחלט מי קובע) לא משתתפים, ולכן שינוי בהם לא מפעיל סנכרון.
// extra: עמודות נוספות — "סטטוס סנכרון" (שלב 2, כלל 6), כדי שעריכה ידנית בה תוחזר.
const QUIET = new Set(["create_only", "undecided"]);
export function syncedColumns(spec, linkColumn, extra = []) {
  const cols = new Set([linkColumn, ...extra].filter(Boolean).map(String));
  for (const f of spec?.fields || []) if (f.col && !QUIET.has(f.direction)) cols.add(String(f.col));
  return cols;
}

// למה התראה לא מפעילה סנכרון.
export const SKIP_TEXT = {
  off: "הסנכרון מהתראות כבוי",
  board: "בורד שלא מסונכרן",
  type: "סוג אירוע שלא מסונכרן",
  archive: "ארכוב או מחיקה: אין פעולה בשלב הזה",
  group: "העברה בין קבוצות: אין פעולה (הקבוצה נגזרת מהסטטוס)",
  no_item: "אין מזהה פריט בהתראה",
  column: "עמודה שלא מסונכרנת",
  own: "שינוי של הסנכרון עצמו",
  paused: "הסנכרון מושבת: ההתראה נרשמה, והשינוי ייבדק בהפעלה מחדש",
};

// הסיבה לסוג אירוע שכבוי בהגדרות (false). סוג אחר שכבוי — "type".
const OFF_REASON = { archive_pulse: "archive", delete_pulse: "archive", move_pulse_into_group: "group" };
const ITEM_ID = /^\d{1,20}$/;

// boards: Map(מזהה בורד ← { key, columns: Set }). config: MONDAY_EVENTS.
// מחזיר { act: true, key } או { act: false, reason }. הסינון של שינויים של הסנכרון עצמו — בנפרד (isOwnEvent),
// כדי לשאול את Monday מי משתמש המפתח רק כשיש התראה שעברה את שאר הבדיקות.
export function eventDecision(facts, { boards, config }) {
  if (!config?.enabled) return { act: false, reason: "off" };
  const board = facts?.boardId ? boards.get(facts.boardId) : null;
  if (!board) return { act: false, reason: "board" };
  const rule = facts.type ? config.types?.[facts.type] : undefined;
  if (rule === undefined || rule === null) return { act: false, reason: "type" };
  if (rule === false) return { act: false, reason: OFF_REASON[facts.type] || "type" };
  if (!facts.itemId || !ITEM_ID.test(facts.itemId)) return { act: false, reason: "no_item" };
  if (rule === "columns") {
    // שינוי שם: עמודת name, גם כשההתראה לא מציינת עמודה.
    const column = facts.type === "update_name" ? "name" : facts.columnId;
    if (!column || !board.columns.has(column)) return { act: false, reason: "column" };
  }
  return { act: true, key: board.key };
}

// שינוי של משתמש מפתח ה-API (ההד של הכתיבה של הסנכרון). משתמש לא ידוע — לא מסננים.
export const isOwnEvent = (facts, ownUserId) => Boolean(ownUserId && facts?.userId && String(facts.userId) === String(ownUserId));
