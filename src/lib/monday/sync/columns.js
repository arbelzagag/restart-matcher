// ── ניהול עמודות הסנכרון: אילו עמודות ב-Monday אפשר לפתוח לעריכה דו-כיוונית. נתונים ולוגיקה טהורה, בלי רשת ובלי מסד. ──
// הכלל (רפאל, 31.12): Base44 קובע בכל העמודות. כל עריכה חדשה ב-Monday מוחזרת, גם כשהשדה ריק ב-Base44.
// רק עמודות שברשימה open אפשר לפתוח, מעמוד הניהול /settings/monday. כל עמודה אחרת נעולה תמיד, גם בשרת:
// הערך שלה מפעיל לוגיקה באפליקציה (שערים, הודעות, התאמת לקוח, סינון מרצים, תשלום), ולכן הוא משתנה רק ב-Base44.
// עמודה פתוחה:
//   • עריכה ב-Monday עוברת ל-Base44, בלי תלות בערך שכבר יש שם.
//   • מחיקה ב-Monday עוברת רק כשהמתג "לאפשר גם מחיקה" דלוק (clear). אחרת הערך של Base44 חוזר.
//   • השתנה בשני הצדדים, או שהצדדים היו שונים כבר ברגע הפתיחה — Base44 קובע.
// עמודה חדשה ברשימה: צריכה גם הגדרת משיכה (pull) בבורד שלה ב-sync/config.
// הכיוון שב-spec של הבורד (direction) משמש את הדוחות ואת ההשלמה החד-פעמית; בסנכרון השוטף קובע רק מה שכאן.
import { CONTACTS_ON } from "@/lib/monday/contacts-board";

export const MONDAY_COLUMNS = {
  open: {
    sales: ["event_purpose", "lead_source", "job_title", "internal_notes"],
    lectures: ["is_accessible"],
    customers: ["address", "website_domain", "industry"],
    ...(CONTACTS_ON ? { contacts: ["job_title", "department", "contact_status"] } : {}),
  },
  // כמה זמן השרת משתמש בהגדרות שכבר קרא, כדי לא לקרוא אותן בכל סנכרון. שינוי נכנס לתוקף תוך הזמן הזה.
  cacheMs: 10000,
  // כמה שינויים נשמרים לכל עמודה, לתצוגת "מי שינה ומתי".
  logMax: 20,
};

export const columnKey = (board, field) => `${board}.${field}`;
export const isOpenable = (board, field, config = MONDAY_COLUMNS) => Boolean(config.open[board]?.includes(field));
export const openableKeys = (config = MONDAY_COLUMNS) => Object.entries(config.open).flatMap(([board, fields]) => fields.map((f) => columnKey(board, f)));

// שדות שהסנכרון השוטף לא נוגע בהם בפריט קיים: נכתבים רק ביצירת פריט, או שעוד לא הוחלט מי קובע בהם.
const OUTSIDE = new Set(["create_only", "undecided"]);

// ההגדרה של שדה אחד בסנכרון השוטף. settings: { "בורד.שדה": { open, clear } }, או null כשההגדרות לא נקראו.
function fieldFor(board, f, settings) {
  if (OUTSIDE.has(f.direction)) return f;
  if (!isOpenable(board, f.field)) return { ...f, direction: "to_monday" };
  // ההגדרות לא נקראו: לא יודעים אם העמודה פתוחה, ולכן לא דורסים בה שום צד. הסנכרון הבא ישלים.
  if (!settings) return { ...f, direction: "paused" };
  const s = settings[columnKey(board, f.field)];
  return s?.open ? { ...f, direction: "both", pullClear: s.clear === true } : { ...f, direction: "to_monday" };
}

// הגדרות הבורד (syncSetup) לפי הגדרות העמודות. pull: רק עמודות פתוחות, ולכן רק אליהן אפשר לכתוב ב-Base44 (syncWritable).
// fill: השלמה חד-פעמית בקישור פריט לרשומה שנפתחה ממנו ("צור באפליקציה") — מה שיש רק ב-Monday נכנס ל-Base44, גם בעמודה חסומה.
export function withColumns(t, settings, { fill = false } = {}) {
  const fields = t.spec.fields.map((f) => fieldFor(t.key, f, settings));
  const open = new Set(fields.filter((f) => f.direction === "both").map((f) => f.field));
  const pull = Object.fromEntries(Object.entries(t.target.pull || {}).filter(([field]) => fill || open.has(field)));
  return { ...t, spec: { ...t.spec, fields }, target: { ...t.target, pull }, columns: { settings, fill } };
}
