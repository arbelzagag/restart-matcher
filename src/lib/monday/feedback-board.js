// ── בורד "Test_Sync משובים" (31.12): המזהים, במקום אחד. נתונים בלבד. ──
// המשוב שהלקוח מילא באפליקציה עובר לכאן, רק מ-Base44 ל-Monday (טופס המשוב של Monday נשאר בבורד נפרד, ולא נוגעים בו).
// הבורד נבנה ידנית ב-Monday. כל עוד אין מזהה בורד — הוא לא נקרא ולא נכתב בשום מקום, והטופס באפליקציה עובד כרגיל.
// מזהה בורד בלי מזהי עמודות — רק קריאת המבנה (דוח המבנה), כדי לקבל את מזהי העמודות.
// כל המזהים ידועים — הבורד נפתח: דוח צל, קישור, דחיפה, סנכרון אחרי מילוי הטופס, כפתור וריצה מתוזמנת.
// "הרצאה", "לקוח" ו"מרצה" — עמודות Connect boards בחיבור חד-כיווני. חיבור דו-כיווני גרם ל-Monday למחוק קישורים (28.12).
// 31.12: הבורד נבנה, והמזהים כאן מקריאת המבנה שלו. בשלוש עמודות הקישור אין allowCreateReflectionColumn, כלומר בלי עמודה מקבילה בבורד השני.
export const FEEDBACK_BOARD = {
  id: "18445606201",
  name: "Test_Sync משובים",
  // הקבוצה שבה נוצרים פריטים חדשים: "משובים חדשים".
  group: "topics",
  // "סטטוס סנכרון": אותן ארבע תוויות כמו בשאר הבורדים (MONDAY_SYNC_STATUS).
  status: "color_mmajzkj3",
  columns: {
    date: "date_mmajfxga", // "תאריך" (Date)
    filler: "text_mmajcb1d", // "שם ממלא הטופס" (Text) — לא חובה
    rating: "rating_mmajkqxd", // "דירוג" (Rating)
    attendees: "numeric_mmajtgq2", // "מספר הנוכחים" (Numbers)
    keep: "long_text_mmaj7rdh", // "במה לשמר" (Long text)
    improve: "long_text_mmajm0tb", // "במה לשפר" (Long text)
    recommend: "long_text_mmajfm32", // "מה לומר למי ששוקל להזמין" (Long text)
    takeaway: "long_text_mmajhn9q", // "מה לקחת מההרצאה" (Long text)
    // "על מה בהרצאה תרצה לשמוע עוד" (Text). יש בבורד עוד עמודה בשם הזה, מסוג Long text (long_text_mmajgt3h) — לא בשימוש.
    hearMore: "text_mmaj20s",
    files: "file_mmajhgfd", // "תמונות וסרטונים" (Files) — לא חובה
    lecture: "board_relation_mmaja9qh", // "הרצאה" (Connect boards ← הרצאות test_sync)
    customer: "board_relation_mmajxe1z", // "לקוח" (Connect boards ← לקוחות משלמים test_sync)
    lecturer: "board_relation_mmajd7kh", // "רשימת מרצים test_sync" (Connect boards ← רשימת מרצים test_sync)
    link: "link_mmaj8vf1", // "base44" (Link)
  },
};

// עמודות שהבורד יכול להיות בלעדיהן: השדה פשוט לא נכתב.
export const FEEDBACK_OPTIONAL = ["filler", "files"];

// הבורד פתוח: יש מזהה, קבוצה, ומזהה לכל עמודה שאינה ברשימת הלא-חובה.
export const feedbackReady = (board) =>
  Boolean(board.id && board.group) && Object.entries(board.columns).every(([key, id]) => Boolean(id) || FEEDBACK_OPTIONAL.includes(key));
export const FEEDBACK_ON = feedbackReady(FEEDBACK_BOARD);
