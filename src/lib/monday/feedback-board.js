// ── בורד "משובים test_sync" (31.12): המזהים, במקום אחד. נתונים בלבד. ──
// המשוב שהלקוח מילא באפליקציה עובר לכאן, רק מ-Base44 ל-Monday (טופס המשוב של Monday נשאר בבורד נפרד, ולא נוגעים בו).
// הבורד נבנה ידנית ב-Monday. כל עוד אין מזהה בורד — הוא לא נקרא ולא נכתב בשום מקום, והטופס באפליקציה עובד כרגיל.
// מזהה בורד בלי מזהי עמודות — רק קריאת המבנה (דוח המבנה), כדי לקבל את מזהי העמודות.
// כל המזהים ידועים — הבורד נפתח: דוח צל, קישור, דחיפה, סנכרון אחרי מילוי הטופס, כפתור וריצה מתוזמנת.
// "הרצאה", "לקוח" ו"מרצה" — עמודות Connect boards בחיבור חד-כיווני. חיבור דו-כיווני גרם ל-Monday למחוק קישורים (28.12).
export const FEEDBACK_BOARD = {
  id: null,
  name: "משובים test_sync",
  // הקבוצה שבה נוצרים פריטים חדשים: "משובים חדשים".
  group: null,
  // "סטטוס סנכרון" (Status, עם התוויות "מסונכרן" ו"שגיאת סנכרון").
  status: null,
  columns: {
    date: null, // "תאריך ההרצאה" (Date)
    filler: null, // "שם ממלא הטופס" (Text) — לא חובה
    rating: null, // "דירוג" (Rating)
    attendees: null, // "מספר הנוכחים" (Numbers)
    keep: null, // "מה לשמר" (Long text)
    improve: null, // "במה לשפר" (Long text)
    recommend: null, // "מה לומר למי ששוקל להזמין" (Long text)
    takeaway: null, // "מה לקחת מההרצאה" (Long text)
    hearMore: null, // "על מה לשמוע עוד" (Text)
    files: null, // "תמונות וסרטונים" (Files) — לא חובה
    lecture: null, // "הרצאה" (Connect boards ← הרצאות test_sync)
    customer: null, // "לקוח" (Connect boards ← לקוחות משלמים test_sync)
    lecturer: null, // "מרצה" (Connect boards ← רשימת מרצים test_sync)
    link: null, // "base44" (Link)
  },
};

// עמודות שהבורד יכול להיות בלעדיהן: השדה פשוט לא נכתב.
export const FEEDBACK_OPTIONAL = ["filler", "files"];

// הבורד פתוח: יש מזהה, קבוצה, ומזהה לכל עמודה שאינה ברשימת הלא-חובה.
export const feedbackReady = (board) =>
  Boolean(board.id && board.group) && Object.entries(board.columns).every(([key, id]) => Boolean(id) || FEEDBACK_OPTIONAL.includes(key));
export const FEEDBACK_ON = feedbackReady(FEEDBACK_BOARD);
