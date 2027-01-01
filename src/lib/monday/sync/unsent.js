// ── ערכים שלא נכתבו ל-Monday בפריט שהסנכרון שלו הצליח (31.12, פנייה 1195). טהור: לא קורא ולא כותב. ──
// הכלל: כל מה שמסמן את הפריט "שגיאת סנכרון" (MONDAY_SYNC_STATUS.errorReasons) נשמר גם כבעיה של הרשומה באפליקציה,
// כדי ששני הצדדים יגידו אותו דבר: התגית "בעיה בסנכרון", "מצב ובעיות" והתוצאה של "סנכרון עכשיו".
// הבעיה יורדת לבד בסנכרון הבא שבו הערך נכתב.
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { MONDAY_SYNC_STATUS } from "@/lib/monday/sync/config";
import { holdText } from "@/lib/monday/sync/hold-text";

const ERRORS = new Set(MONDAY_SYNC_STATUS.errorReasons);
// linksLater: סנכרון נוסף של אותה רשומה בא מיד אחרי (למשל אחרי שנוצר פריט ללקוח חדש) — קישור חסר עוד לא נחשב בעיה.
export const isUnsent = (x, { linksLater = false } = {}) => ERRORS.has(x?.reason) && !(linksLater && x.reason === "no_linked_item");

// הרשומה שבקצה השני של עמודת קישור, לפי הבורד שלה.
const LINKED = { customers: "לקוח", lecturers: "מרצה", contacts: "איש הקשר", lectures: "הרצאה", sales: "פנייה" };
const boardOf = (key) => MONDAY_BOARD_NAMES[key] || key;

const noItemIn = (board) => `אין פריט מקושר בבורד "${boardOf(board)}"`;

// x: { label, reason, board, ref } — board ו-ref רק בעמודת קישור. why: למה אין לרשומה המקושרת פריט, אם ידוע.
function lineOf(x, why) {
  if (!x.board) return `${x.label || x.field}: ${holdText(x.reason)}`;
  const who = LINKED[x.board] || "רשומה המקושרת";
  if (x.reason === "ambiguous_linked_item") return `הקישור ל${who} לא נכתב: כמה פריטים בבורד "${boardOf(x.board)}" מקושרים לאותה רשומה`;
  return `הקישור ל${who} לא נכתב: ל${who} ${noItemIn(x.board)}${why ? `. ${why}` : ""}`;
}

// הבעיה השמורה היא קישור שמחכה לפריט בבורד הזה (relink.server).
export const waitsForBoard = (text, board) => String(text || "").includes(noItemIn(board));

// הטקסט לבעיה אחת של הרשומה. whyOf(board, ref) ← הבעיה השמורה של הרשומה המקושרת, או null.
export function unsentText(list, whyOf = () => null) {
  return [...new Set((list || []).filter((x) => isUnsent(x)).map((x) => lineOf(x, x.board ? whyOf(x.board, x.ref) : null)))].join(" · ") || null;
}
