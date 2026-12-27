// ── בורד "אנשי קשר test_sync" (הוחלט 25.12): המזהים, במקום אחד. נתונים בלבד. ──
// הבורד נבנה ידנית ב-Monday. כל עוד אין מזהה בורד — הבורד לא נקרא ולא נכתב בשום מקום.
// מזהה בורד בלי מזהי עמודות — רק קריאת המבנה (דוח המבנה), כדי לקבל את מזהי העמודות.
// כל המזהים ידועים — הבורד נפתח: דוח צל, קישור, דחיפה, סנכרון בשמירה, כפתור וריצה מתוזמנת.
// פרטי איש הקשר בשני הכיוונים. "לקוח" ועמודת base44 — רק מ-Base44 ל-Monday.
export const CONTACTS_BOARD = {
  // 27.12: הבורד 18445607355 לא חזר ממשתמש מפתח ה-API, ולכן בורד המשובים (18445214495) הוסב לבורד אנשי הקשר.
  // העמודות — מדוח המבנה. כל עוד הן ריקות, הבורד רק נקרא בדוח המבנה.
  id: "18445214495",
  name: "אנשי קשר test_sync",
  // הקבוצה שבה נוצרים פריטים חדשים. "topics" — הקבוצה הראשונה בבורד חדש (לוודא בדוח המבנה).
  group: "topics",
  columns: {
    phone: null, // "טלפון" (Phone)
    email: null, // "מייל" (Email)
    jobTitle: null, // "תפקיד בחברה" (Status)
    department: null, // "תפקיד (חופשי)" (Text)
    status: null, // "סטטוס איש קשר" (Status)
    customer: null, // "לקוח" (Connect boards ← לקוחות משלמים test_sync)
    link: null, // "base44" (Link)
  },
};

// בבורד הלקוחות: "איש קשר מועדף" (Connect boards ← אנשי קשר test_sync). רק מ-Base44 ל-Monday.
export const CUSTOMERS_PREFERRED_COLUMN = null;

export const CONTACTS_BOARD_KNOWN = Boolean(CONTACTS_BOARD.id);
export const CONTACTS_ON = CONTACTS_BOARD_KNOWN && Object.values(CONTACTS_BOARD.columns).every(Boolean);
export const PREFERRED_ON = CONTACTS_ON && Boolean(CUSTOMERS_PREFERRED_COLUMN);
