// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. לא למזג ל-main — עושים revert אחרי שהנתונים נאספו. ──
// בורדי ה-test_sync, והשם שכל מזהה אמור להחזיר (כפי שנמסר בצוות).
// אחרי הקריאה משווים את השם שמאנדי החזיר לשם הצפוי — שם שונה מסומן, כדי לוודא שזה באמת הבורד הנכון.
// הרשימה הזו נפרדת בכוונה מהרשימה המורשית (boards.js), שדרכה עוברת גם כתיבה:
// הבורדים האלה לא נוספו לשם, ולכן אין בבראנץ' הזה שום דרך לכתוב אליהם — רק לקרוא את המבנה.
import { CONTACTS_BOARD } from "@/lib/monday/contacts-board";
import { FEEDBACK_BOARD } from "@/lib/monday/feedback-board";

export const STRUCTURE_BOARDS = [
  { id: "18445214468", name: "מכירת הרצאות test_sync" },
  { id: "18445214577", name: "הרצאות test_sync" },
  { id: "18445214507", name: "רשימת מרצים test_sync" },
  { id: "18445214612", name: "תשלומים חודשיים מרצים test_sync" },
  { id: "18445214602", name: "גביה פרויקטים מרכז מרצים test_sync" },
  { id: "18445214542", name: "לקוחות משלמים test_sync" },
  // בורד אנשי הקשר (25.12): נכנס לרשימה רק כשהמזהה שלו ידוע (contacts-board).
  // 27.12: בורד המשובים (18445214495) הוסב לבורד אנשי הקשר, ולכן הוא כבר לא ברשימה בשם המשובים.
  ...(CONTACTS_BOARD.id ? [{ id: String(CONTACTS_BOARD.id), name: CONTACTS_BOARD.name }] : []),
  // בורד המשובים החדש (31.12): נכנס לרשימה רק כשהמזהה שלו ידוע (feedback-board).
  ...(FEEDBACK_BOARD.id ? [{ id: String(FEEDBACK_BOARD.id), name: FEEDBACK_BOARD.name }] : []),
];

export const STRUCTURE_BOARD_IDS = STRUCTURE_BOARDS.map((b) => b.id);

// קריאה לפי מזהה ידני (27.12), לבדיקת בורד שלא חוזר או מזהה חדש:
// בורד שברשימה הזו לא נקרא בשום מצב — הבקשה נדחית לפני שהיא יוצאת.
export const NEVER_READ_BOARDS = ["4207085357"];
// בורד שאינו ברשימה נקרא קודם רק השם שלו. המבנה המלא נקרא רק אם השם כולל test_sync.
export const isTestSyncName = (name) => /test_sync/i.test(String(name ?? ""));

// השוואה מדויקת למזהה מהרשימה (בלי רווחים, בלי חלקי מזהה).
export const isStructureBoard = (boardId) => STRUCTURE_BOARD_IDS.includes(String(boardId ?? ""));

// העותקים הקודמים (Duplicate of). לתצוגה בלבד — כדי לזהות עמודת קישור שעדיין מצביעה עליהם. לא נקראים.
export const PREVIOUS_COPIES = {
  "18441119562": "Duplicate of מכירת הרצאות",
  "18441119576": "Duplicate of הרצאות",
  "18441120103": "Duplicate of רשימת מרצים",
  "18441122288": "Duplicate of תשלומים חודשיים מרצים",
  "18441122327": "Duplicate of גביה פרויקטים מרכז מרצים",
  "18441122759": "Duplicate of לקוחות משלמים",
  "18444588299": "Duplicate of משובים הרצאות",
};

// השוואת שמות בלי הבדלי רווחים (למשל רווח כפול ב«תשלומים חודשיים  מרצים»).
const normName = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
export const sameBoardName = (a, b) => normName(a) === normName(b);

// לאילו בורדים מצביעה עמודה: בעמודת קישור (board_relation) — לפי boardIds,
// במראה (mirror / lookup) — לפי הבורדים שמהם היא מציגה עמודות. הגדרות שלא ניתן לקרוא → רשימה ריקה.
export function linkedBoardIds(column) {
  let s = column?.settings_str;
  try {
    s = typeof s === "string" ? JSON.parse(s || "{}") : s || {};
  } catch {
    return [];
  }
  if (!s || typeof s !== "object") return [];
  const ids = [];
  if (Array.isArray(s.boardIds)) ids.push(...s.boardIds);
  if (s.boardId != null) ids.push(s.boardId);
  if (s.displayed_linked_columns && typeof s.displayed_linked_columns === "object") ids.push(...Object.keys(s.displayed_linked_columns));
  return [...new Set(ids.map(String))];
}

// סוג היעד: בורד test_sync / עותק קודם / בורד אחר.
export function describeLinkedBoard(boardId) {
  const id = String(boardId);
  const own = STRUCTURE_BOARDS.find((b) => b.id === id);
  if (own) return { id, kind: "test_sync", label: own.name };
  if (PREVIOUS_COPIES[id]) return { id, kind: "previous", label: `${PREVIOUS_COPIES[id]} (עותק קודם)` };
  return { id, kind: "other", label: `בורד אחר: ${id}` };
}

export const LINK_COLUMN_TYPES = ["board_relation", "mirror", "lookup", "dependency"];
