// מדיניות סמכותית אחת: מתי מותר ליזום בקשת זמינות למרצה.
// אותה לוגיקה משמשת את שכבת השמירה (process.server.js), את פעולת השליחה (inquiry-fns.js)
// ואת ממשק הפנייה — כדי שלא יהיה פער בין מה שהממשק מתיר למה שהשרת אוכף.
import { formFromRecord, missingOf, excludedOf, intakeRequiredOf } from "@/lib/inquiry";

const CLOSED_SALES = ["did_not_happen", "future_opportunity"];
const LOCKED_OP = ["assigned", "completed", "cancelled", "not_held"];

// ליבת הכלל על ערכים מנורמלים. missingLabels = תוויות השדות שעוד לא הושלמו (ריקים, או מהטופס וטרם נשמרו בידי המנהל).
// רשימה ריקה = מותר לשלוח. המחיר אינו נדרש לשליחה — הוא נדרש רק בשיבוץ הסופי.
export function sendBlockers({ assigned, callCompletedAt, salesStatus, operationalStatus, missingLabels = [] }) {
  if (assigned) return ["כבר שובץ מרצה לפנייה"];
  if (CLOSED_SALES.includes(salesStatus)) return ["ההזמנה לא יצאה לפועל — אי אפשר לשלוח בקשות זמינות"];
  if (LOCKED_OP.includes(operationalStatus)) return ["הפנייה כבר בשלב שיבוץ או אחריו — אי אפשר לשלוח בקשות זמינות"];

  const blockers = [];
  if (!callCompletedAt) blockers.push("יש לתעד שהשיחה עם הלקוח התקיימה לפני שליחת בקשות זמינות");
  if (salesStatus === "new") blockers.push("יש להעביר את הפנייה לבירור וסגירת פרטים לפני שליחת בקשות זמינות");
  if (missingLabels.length) blockers.push(`נדרש להשלמה: ${missingLabels.join(", ")}`);
  return blockers;
}

// אותו כלל על רשומת ההזדמנות המלאה — משמש את השרת.
export function sendBlockersOf(opp, account, contact) {
  if (!opp) return ["הפנייה לא נמצאה"];
  const missing = missingOf(
    formFromRecord(opp, account, contact),
    opp.confirmed_fields || [],
    excludedOf(intakeRequiredOf(opp))
  );
  return sendBlockers({
    assigned: !!opp.assigned_lecturer_id,
    callCompletedAt: opp.call_completed_at,
    salesStatus: opp.sales_status,
    operationalStatus: opp.operational_status,
    missingLabels: missing.map((f) => f.label),
  });
}