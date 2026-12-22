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
export const sameBoardName = (a, b) => String(a ?? "").replace(/\s+/g, " ").trim() === String(b ?? "").replace(/\s+/g, " ").trim();
