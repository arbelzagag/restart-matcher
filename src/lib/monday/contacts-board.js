// ── בורד "אנשי קשר test_sync" (הוחלט 25.12): המזהים, במקום אחד. נתונים בלבד. ──
// הבורד נבנה ידנית ב-Monday. כל עוד אין מזהה בורד — הבורד לא נקרא ולא נכתב בשום מקום.
// מזהה בורד בלי מזהי עמודות — רק קריאת המבנה (דוח המבנה), כדי לקבל את מזהי העמודות.
// כל המזהים ידועים — הבורד נפתח: דוח צל, קישור, דחיפה, סנכרון בשמירה, כפתור וריצה מתוזמנת.
// פרטי איש הקשר בשני הכיוונים. "לקוח" ועמודת base44 — רק מ-Base44 ל-Monday.
export const CONTACTS_BOARD = {
  // 27.12: הבורד 18445607355 לא חזר ממשתמש מפתח ה-API, ולכן בורד המשובים (18445214495) הוסב לבורד אנשי הקשר.
  // העמודות — מדוח המבנה (27.12, אחרי תיקון הבורד).
  id: "18445214495",
  name: "אנשי קשר test_sync",
  // הקבוצה שבה נוצרים פריטים חדשים: "אנשי קשר" (המזהה topics, לפי דוח המבנה 27.12).
  group: "topics",
  columns: {
    phone: "phone_mmaesz88", // "טלפון" (Phone)
    email: "email_mmaekky9", // "מייל" (Email)
    jobTitle: "color_mmaevpr2", // "תפקיד בחברה" (Status)
    department: "text_mmaeezzd", // "תפקיד (חופשי)" (Text)
    status: "color_mmaej5vb", // "סטטוס איש קשר" (Status)
    customer: "board_relation_mmaerth6", // "לקוח" (Connect boards ← לקוחות משלמים test_sync)
    link: "link_mmaefeea", // "base44" (Link)
  },
};

// בבורד הלקוחות: "איש קשר מועדף" (Connect boards ← אנשי קשר test_sync). רק מ-Base44 ל-Monday.
// 28.12: נוצרה מחדש בחיבור חד-כיווני (allowCreateReflectionColumn: false). הקודמת (board_relation_mmaemnv8) הייתה מחוברת
// דו-כיוונית ל"לקוח" בבורד אנשי הקשר, ולכן Monday הוסיף אליה כל איש קשר של הלקוח ומחק את "לקוח" כשנכתב המועדף.
export const CUSTOMERS_PREFERRED_COLUMN = "board_relation_mmafmn3q";

export const CONTACTS_BOARD_KNOWN = Boolean(CONTACTS_BOARD.id);
export const CONTACTS_ON = CONTACTS_BOARD_KNOWN && Object.values(CONTACTS_BOARD.columns).every(Boolean);
export const PREFERRED_ON = CONTACTS_ON && Boolean(CUSTOMERS_PREFERRED_COLUMN);
