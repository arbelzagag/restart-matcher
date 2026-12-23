// ── כלי פיתוח: דוח צל. קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// ארבעת בורדי ה-test_sync שהסנכרון משתמש בהם. בורד נכנס לדוח רק כשהלוגיקה שלו נבנתה (ready).
// המזהים לקוחים מרשימת הקריאה של test_sync, ולכן אין כאן דרך לפנות לבורד אחר.
import { STRUCTURE_BOARDS } from "@/lib/monday/structure-boards";

const nameOf = (id) => STRUCTURE_BOARDS.find((b) => b.id === id)?.name || id;

export const SHADOW_BOARDS = [
  { key: "lecturers", id: "18445214507", ready: true },
  { key: "sales", id: "18445214468", ready: false },
  { key: "lectures", id: "18445214577", ready: false },
  { key: "customers", id: "18445214542", ready: false },
].map((b) => ({ ...b, name: nameOf(b.id) }));

export const SHADOW_BOARD_KEYS = SHADOW_BOARDS.map((b) => b.key);

export const shadowBoard = (key) => SHADOW_BOARDS.find((b) => b.key === key) || null;

// קישורים לבדיקה ידנית ב-Monday.
export const mondayBoardUrl = (boardId) => `https://restart-ensemble.monday.com/boards/${boardId}`;
export const mondayItemUrl = (boardId, itemId) => `${mondayBoardUrl(boardId)}/pulses/${itemId}`;
