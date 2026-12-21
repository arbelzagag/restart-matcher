// שחזור הרצאה שבוטלה — כללים משותפים לדפדפן ולשרת. הלוגיקה עצמה: lecture-restore.server.js.
// השחזור מחזיר את ההרצאה ל״בירור וסגירת פרטים״ בלי השיבוץ הקודם; המרצה נבחר מחדש בתהליך הרגיל.

// הפרטים שהמנהל עובר עליהם במסך השחזור — אלה שהכי סביר שהשתנו מאז הביטול.
// (מפתחות טופס הפנייה מ-inquiry.js. לקוח, נושא והערות נשארים כמו שהם, ואפשר לערוך אותם בדף הפנייה.)
export const RESTORE_KEYS = ["date", "time", "format", "location", "participants", "audience", "fee"];

// אפשר לשחזר רק הרצאה: הזמנה שאושרה, שובץ לה מרצה, ובוטלה אחרי השיבוץ.
// ״לא התקיימה״ הגיעה רק מייבוא ישן — לא משחזרים. פנייה שבוטלה לפני שיבוץ אינה הרצאה (מחוץ לתכולה).
export const isRestorableRecord = (o) =>
  !!o && o.sales_status === "approved" && o.operational_status === "cancelled" && !!o.assigned_lecturer_id;

// אותו כלל על מבנה התצוגה של הלוח (views.server.js).
export const isRestorableView = (o) => !!o && o.salesStatus === "approved" && o.opStatus === "cancelled" && !!o.lecturer;
