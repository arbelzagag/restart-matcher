import { CONTACTS_BOARD } from "@/lib/monday/contacts-board";

// ── ה-webhook מ-Monday: הגדרות כנתונים. ──
// בשלב הזה ה-webhook רק מעביר את ה-JSON שהתקבל לכתובת אחרת, ולא עושה שום פעולה על סמך ההתראה.
// כל ההגדרות כאן, כדי שפאנל השליטה יוכל להחליף אותן בהמשך בלי לשנות את הלוגיקה.
// הריפו ציבורי, ולכן המפתחות וכתובת ההעברה לא בקוד: הם נשמרים כסודות ב-Base44.
export const MONDAY_WEBHOOK = {
  // תחת /api/public-routes/: רק שם התצוגה המקדימה של Base44 מקבלת קריאות מבחוץ.
  path: "/api/public-routes/monday-webhook",
  // המפתח מגיע בכותרת, ולא בכתובת: כך הוא לא נרשם ביומני הבקשות.
  tokenHeader: "x-api-key",
  // סוד עם מפתח אחד או כמה מפתחות מופרדים בפסיק. כמה מפתחות = החלפת מפתח בלי הפסקה:
  // מוסיפים חדש, מעדכנים את הכותרת אצל השולח, ומוחקים את הישן.
  keysSecret: "MondayWebhookKey",
  minKeyLength: 32,
  // סוד עם הכתובת שאליה מועבר ה-JSON (https בלבד).
  forwardSecret: "MondayWebhookForwardUrl",
  // רק התראות מבורדי test_sync מועברות. התראה מבורד אחר מתקבלת (כדי ש-Monday לא ינסה שוב) ולא מועברת.
  boards: [
    "18445214468", // מכירת הרצאות test_sync
    "18445214577", // הרצאות test_sync
    "18445214507", // רשימת מרצים test_sync
    "18445214542", // לקוחות משלמים test_sync
    "18445214612", // תשלומים חודשיים מרצים test_sync
    "18445214602", // גביה פרויקטים מרכז מרצים test_sync
    "18445214495", // משובים והרצאות test_sync
    ...(CONTACTS_BOARD.id ? [String(CONTACTS_BOARD.id)] : []), // אנשי קשר test_sync (25.12)
  ],
  // פרטי בנק לא יוצאים מהשרת (המסמך): הערך בעמודות הבנק מוחלף בסימון.
  redact: [
    { board: "18445214507", column: "text_mm15z74", marker: "(מולא)" }, // רשימת מרצים: פרטי חשבון בנק
    { board: "18445214612", column: "lookup_mm19fysh", marker: "(מולא)" }, // תשלומים: מראה של פרטי הבנק
  ],
  maxBodyBytes: 512 * 1024,
  forwardTimeoutMs: 10000,
};
