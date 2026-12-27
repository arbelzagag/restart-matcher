// שחזור הרצאה שבוטלה או פנייה ש״לא יצאה לפועל״ — כללים משותפים לדפדפן ולשרת. הלוגיקה עצמה: lecture-restore.server.js.
// כל שחזור מחזיר ל״בירור וסגירת פרטים״ בלי שיבוץ; המרצה נבחר (מחדש) בתהליך הרגיל.

// הפרטים שהמנהל עובר עליהם במסך השחזור — אלה שהכי סביר שהשתנו מאז הביטול.
// (מפתחות טופס הפנייה מ-inquiry.js. לקוח, נושא והערות נשארים כמו שהם, ואפשר לערוך אותם בדף הפנייה.)
export const RESTORE_KEYS = ["date", "time", "format", "location", "participants", "audience", "fee"];

// מה אפשר לשחזר:
//  • הזמנה שאושרה ובוטלה — אחרי שיבוץ מרצה (הרצאה) או לפניו (״בוטלה לפני שיבוץ״).
//  • פנייה ש״לא יצאה לפועל״ — בוטלה לפני אישור ההזמנה.
// לא משחזרים: ״לא התקיימה״ (הגיעה רק מייבוא ישן) ו״נסגרה כהזדמנות עתידית״ (לא ביטול; נתונים ישנים בלבד).
export const isRestorableRecord = (o) =>
  !!o && (o.sales_status === "did_not_happen" || (o.sales_status === "approved" && o.operational_status === "cancelled"));

// אותו כלל על מבנה התצוגה של הלוח (views.server.js).
export const isRestorableView = (o) =>
  !!o && (o.salesStatus === "did_not_happen" || (o.salesStatus === "approved" && o.opStatus === "cancelled"));

// הרצאה = הזמנה שאושרה ושובץ לה מרצה. כל השאר — ״פנייה״ (בכותרות ובטקסטים של מסך השחזור).
export const isLectureRecord = (o) => !!o && o.sales_status === "approved" && !!o.assigned_lecturer_id;
