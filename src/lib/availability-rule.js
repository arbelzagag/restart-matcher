// מדיניות סמכותית אחת: מתי מותר ליזום בקשת זמינות למרצה.
// אותה לוגיקה משמשת את שכבת השמירה (process.server.js), את פעולת השליחה (inquiry-fns.js)
// ואת ממשק הפנייה — כדי שלא יהיה פער בין מה שהממשק מתיר למה שהשרת אוכף.
import { formFromRecord, missingOf, excludedOf, intakeRequiredOf, requiredKeys, isFilled, fieldByKey } from "@/lib/inquiry";

const CLOSED_SALES = ["did_not_happen", "future_opportunity"];
const LOCKED_OP = ["assigned", "completed", "cancelled", "not_held"];

// שתי דרכים לשלוח בקשות זמינות: מוגן (כל הפרטים, כולל מחיר), או בלי מחיר בלבד, כשניר מסמן זאת במפורש.
// תאריך, שעה, מיקום וכל פרט אחר שחסר חוסמים תמיד. בלי מחיר אי אפשר לשבץ (assign-gate.js).
export const SEND_OVERRIDABLE_KEYS = ["date", "time", "fee"];

// חלוקת הפרטים החסרים: soft = ניתנים לחריגה, hard = חוסמים תמיד.
export const splitMissing = (missing = []) => ({
  soft: missing.filter((f) => SEND_OVERRIDABLE_KEYS.includes(f.key)),
  hard: missing.filter((f) => !SEND_OVERRIDABLE_KEYS.includes(f.key)),
});

// ליבת הכלל על ערכים מנורמלים. missingLabels = תוויות השדות שעוד לא הושלמו (ריקים, או מהטופס וטרם נשמרו בידי המנהל).
// רשימה ריקה = מותר לשלוח. בחריגה מפורשת (override) הקורא מעביר רק את החסרים שאינם ניתנים לחריגה.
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

// אותו כלל על רשומת ההזדמנות המלאה — משמש את השרת. override = ניר אישר במפורש שליחה בלי מחיר.
// valueIds — הערכים המקושרים לפנייה (לפחות אחד נדרש לשליחה).
export function sendBlockersOf(opp, account, contact, { override = false, valueIds = [] } = {}) {
  if (!opp) return ["הפנייה לא נמצאה"];
  const missing = missingOf(
    { ...formFromRecord(opp, account, contact), valueIds },
    opp.confirmed_fields || [],
    excludedOf(intakeRequiredOf(opp))
  );
  const counted = override ? splitMissing(missing).hard : missing;
  return sendBlockers({
    assigned: !!opp.assigned_lecturer_id,
    callCompletedAt: opp.call_completed_at,
    salesStatus: opp.sales_status,
    operationalStatus: opp.operational_status,
    missingLabels: counted.map((f) => f.label),
  });
}

// ״שיבוץ ישיר״ — ניר כבר דיבר עם המרצה ועם הלקוח, ולכן אין צורך בערכים (הם להתאמה), בסימוני V
// ובסימון ״השיחה התקיימה״ (תיבת ״הלקוח אישר את הפרטים״ בחלון השיבוץ מחליפה אותם).
// נשאר חובה רק מה שבלעדיו ההרצאה לא יכולה לקרות: איש קשר וטלפון, ארגון, אופן, מיקום, תאריך ושעה.
// המחיר (או ״ללא חיוב״) נבדק בשיבוץ עצמו.
const DIRECT_SKIP = ["fee"];
export function directEntryBlockers(opp, account, contact) {
  if (!opp) return ["הפנייה לא נמצאה"];
  if (opp.assigned_lecturer_id) return ["כבר שובץ מרצה לפנייה"];
  if (CLOSED_SALES.includes(opp.sales_status)) return ["ההזמנה לא יצאה לפועל — אי אפשר לשבץ"];
  if (LOCKED_OP.includes(opp.operational_status)) return ["הפנייה כבר בשלב שיבוץ או אחריו"];
  const form = formFromRecord(opp, account, contact);
  const missing = requiredKeys(form).filter((k) => !DIRECT_SKIP.includes(k) && !isFilled(form, k)).map(fieldByKey);
  return missing.length ? [`לפני שיבוץ ישיר נדרש להשלים בפרטי ההזמנה: ${missing.map((f) => f.label).join(", ")}`] : [];
}
