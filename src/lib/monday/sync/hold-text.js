// ── למה שדה מוחזק בסנכרון (לא עובר לאף צד): הטקסט לכל סיבה. נתונים בלבד. ──
// משמש את התצוגה המקדימה בכרטיס הסנכרון ואת כפתור הסנכרון שבראש המסכים.
export const HOLD_TEXT = {
  both_changed: "השתנה בשני הצדדים מאז הסנכרון האחרון",
  monday_cleared: "נמחק ב-Monday (מחיקה ב-Monday לא עוברת ל-Base44)",
  base44_cleared: "נמחק ב-Base44, והערך ב-Monday לא נמחק (השתנה שם, או שהשדה לא נמחק ב-Monday)",
  no_memory: "שונה בשני הצדדים, ואין זיכרון של הסנכרון הקודם",
  memory_unavailable: "שונה בשני הצדדים, וזיכרון הסנכרון לא זמין",
  not_pullable: "השתנה ב-Monday, והשדה עוד לא נמשך ל-Base44",
  label_unknown: "השתנה ב-Monday לתווית שאין לה ערך ב-Base44",
  unsupported: "השתנה ב-Monday, וסוג העמודה עוד לא נמשך",
  not_pushed: "השתנה ב-Base44, והשדה לא נדחף בשלב הזה",
  base44_empty: "ריק ב-Base44, והערך הישן ב-Monday נשאר (משלימים ביישור, חלק 3)",
  undecided: "עוד לא הוחלט מי קובע בשדה הזה",
  base44_invalid: "הערך ב-Base44 לא תקין, ולכן לא נכתב ל-Monday. מתקנים ב-Base44",
  monday_invalid: "הערך ב-Monday לא תקין. מתקנים ב-Monday",
  no_contact: "השתנה ב-Monday, ואין איש קשר מקושר ב-Base44 שאפשר לכתוב אליו",
  contact_missing: "איש הקשר המקושר לא נמצא ב-Base44",
  base44_rule: "Base44 לא מקבל את הערך",
  no_account: "השתנה ב-Monday, ואין לקוח מקושר ב-Base44 שאפשר לכתוב אליו",
  account_missing: "הלקוח המקושר לא נמצא ב-Base44",
  has_coordinates: "לפנייה יש מיקום במפה, והכתובת החדשה לא תתאים לו. מעדכנים ב-Base44",
  empty: "התרוקן ב-Monday",
  // ערך שלא נכתב ל-Monday (push/values). הטקסט של עמודת קישור: sync/unsent.
  invalid_phone: "הטלפון ב-Base44 לא תקין, ולכן לא נכתב ל-Monday. מתקנים ב-Base44",
  invalid_email: "המייל ב-Base44 לא תקין, ולכן לא נכתב ל-Monday. מתקנים ב-Base44",
  invalid_number: "המספר ב-Base44 לא תקין, ולכן לא נכתב ל-Monday. מתקנים ב-Base44",
  invalid_date: "התאריך ב-Base44 לא תקין, ולכן לא נכתב ל-Monday. מתקנים ב-Base44",
  no_linked_item: "לרשומה המקושרת עוד אין פריט בבורד שלה",
  ambiguous_linked_item: "כמה פריטים בבורד השני מקושרים לאותה רשומה",
  label_missing: "אין בעמודה ב-Monday תווית בשם הזה. מוסיפים אותה ב-Monday",
  label_inactive: "התווית בעמודה ב-Monday מושבתת. מפעילים אותה ב-Monday",
  settings_unavailable: "הגדרות העמודות לא נקראו, ולכן השדה לא עבר. הסנכרון הבא ישלים",
};

// סיבות שגרתיות (צפויות בכל ריצה): מוצגות אחרונות, כדי שסיבה חריגה תופיע קודם.
export const ROUTINE_HOLDS = new Set(["base44_empty", "not_pushed", "undecided", "not_pullable"]);
export const holdText = (reason) => HOLD_TEXT[reason] || reason;
