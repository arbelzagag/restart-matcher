// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// הבורדים שאת המבנה שלהם קוראים, והשם שכל מזהה אמור להחזיר (כפי שנמסר בצוות).
// אחרי הקריאה משווים את השם שמאנדי החזיר לשם הצפוי — שם שונה מסומן, כדי לוודא שזה באמת הבורד הנכון.
// בורד שאינו ברשימה המורשית (boards.js) לא נקרא בכלל — השרת דוחה אותו לפני שיוצאת בקשה.
import { isAllowedBoard } from "@/lib/monday/boards";

export const STRUCTURE_BOARDS = [
  { id: "18441119562", name: "Duplicate of מכירת הרצאות" },
  { id: "18441119576", name: "Duplicate of הרצאות" },
  { id: "18441120103", name: "Duplicate of רשימת מרצים" },
  { id: "18441122288", name: "Duplicate of תשלומים חודשיים מרצים" },
  { id: "18441122327", name: "Duplicate of גביה פרויקטים מרכז מרצים" },
  { id: "18441122759", name: "Duplicate of לקוחות משלמים" },
  // נוסף לרשימה המורשית רק בבראנץ' הזמני הזה (boards.js).
  { id: "18444588299", name: "Duplicate of משובים הרצאות" },
].map((board) => ({ ...board, allowed: isAllowedBoard(board.id) }));

// השוואת שמות בלי הבדלי רווחים (למשל רווח כפול ב«תשלומים חודשיים  מרצים»).
const normName = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
export const sameBoardName = (a, b) => normName(a) === normName(b);

// בורדי ה-Subitems (תתי-פריטים): לכל בורד ראשי יש בורד Subitems משלו. המזהים לקוחים מהגדרות עמודת Subitems
// שחזרו בקריאת המבנה. כאן קוראים גם את התוכן (שמות וערכים) — כדי לבדוק אם תתי-הפריטים משמשים בפועל.
// לבורד «משובים הרצאות» אין עמודת Subitems.
export const SUBITEM_BOARDS = [
  { id: "18441119565", parentId: "18441119562" },
  { id: "18441119581", parentId: "18441119576" },
  { id: "18441120105", parentId: "18441120103" },
  { id: "18441122292", parentId: "18441122288" },
  { id: "18441122330", parentId: "18441122327" },
  { id: "18441122765", parentId: "18441122759" },
].map((board) => ({
  ...board,
  parentName: STRUCTURE_BOARDS.find((p) => p.id === board.parentId)?.name || "",
  allowed: isAllowedBoard(board.id),
}));

// בדיקה לפני קריאת תוכן: שם בורד ה-Subitems חייב לכלול את שם הבורד הראשי שלו
// (במאנדי בורד תתי-הפריטים נקרא בדרך כלל «Subitems of <שם הבורד>»). שם אחר — התוכן לא נקרא.
export const isSubitemsBoardOf = (name, parentName) => !!normName(parentName) && normName(name).includes(normName(parentName));
