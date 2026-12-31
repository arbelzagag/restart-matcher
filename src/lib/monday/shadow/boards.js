// ── כלי פיתוח: דוח צל. קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// בורדי ה-test_sync. בורד נכנס לדוח רק כשהלוגיקה שלו נבנתה (ready).
// ארבעת הראשונים מסונכרנים מול רשומות ב-Base44. תשלומים וגבייה של Monday: בהם הדוח בודק רק קישורים ומראות (linked.js).
// 27.12: בורד המשובים הקודם הוסב לבורד אנשי הקשר. 31.12: בורד משובים חדש (feedback-board), רק כשכל המזהים שלו ידועים.
// המזהים לקוחים מרשימת הקריאה של test_sync, ולכן אין כאן דרך לפנות לבורד אחר.
import { CONTACTS_BOARD, CONTACTS_ON } from "@/lib/monday/contacts-board";
import { FEEDBACK_BOARD, FEEDBACK_ON } from "@/lib/monday/feedback-board";
import { STRUCTURE_BOARDS } from "@/lib/monday/structure-boards";

const nameOf = (id) => STRUCTURE_BOARDS.find((b) => b.id === id)?.name || id;

export const SHADOW_BOARDS = [
  { key: "lecturers", id: "18445214507", ready: true },
  { key: "sales", id: "18445214468", ready: true },
  { key: "lectures", id: "18445214577", ready: true },
  { key: "customers", id: "18445214542", ready: true },
  // אנשי קשר (25.12): רק כשכל המזהים ידועים (contacts-board).
  ...(CONTACTS_ON ? [{ key: "contacts", id: String(CONTACTS_BOARD.id), ready: true }] : []),
  ...(FEEDBACK_ON ? [{ key: "feedback", id: String(FEEDBACK_BOARD.id), ready: true }] : []),
  { key: "payments", id: "18445214612", ready: true },
  { key: "collection", id: "18445214602", ready: true },
].map((b) => ({ ...b, name: nameOf(b.id) }));

export const SHADOW_BOARD_KEYS = SHADOW_BOARDS.map((b) => b.key);

export const shadowBoard = (key) => SHADOW_BOARDS.find((b) => b.key === key) || null;

// קישורים לבדיקה ידנית ב-Monday.
export const mondayBoardUrl = (boardId) => `https://restart-ensemble.monday.com/boards/${boardId}`;
export const mondayItemUrl = (boardId, itemId) => `${mondayBoardUrl(boardId)}/pulses/${itemId}`;
