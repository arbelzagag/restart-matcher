// ── שלב היישור מ-Monday ל-Base44: ההגדרות. נתונים בלבד, כדי שאפשר יהיה לערוך אותם בעתיד מפאנל השליטה. ──
// לכל בורד: לאיזו ישות נכתב, אילו שדות מהדוח נמשכים ולאן, והאם פריט שקיים רק ב-Monday יוצר רשומה חדשה.
// שדה שלא ברשימה לא נמשך, ורק נספר בתצוגה המקדימה ("לא נמשך בשלב הזה").
//   to: "record"  — שדה ברשומה עצמה.
//   to: "contact" — שדה באיש הקשר של הפנייה (requester_contact_id).
//   enumName      — ערך מרשימה: התווית ב-Monday מתורגמת למפתח ב-Base44.
//   noContact     — נכתב רק כשלרשומה אין איש קשר מקושר (אחרת השם בא מאיש הקשר).
// create: פריט שקיים רק ב-Monday ← רשומה חדשה. name: השדה שמקבל את שם הפריט. defaults: ערכים קבועים ברשומה החדשה.
// נכתב רק לשדה ריק ב-Base44 — ערך קיים לא נדרס. הכתיבה במצב ייבוא: כללי שלמות בלבד, בלי אוטומציות ובלי הודעות.
export const MONDAY_PULL = {
  // עד כמה שורות בכל הרצה, וזמן הכתיבה מתחילת הבקשה (כמו בדחיפה).
  maxPerRun: 100,
  timeBudgetMs: 20000,
  verifyBeforeMs: 25000,
  boards: [
    // מרצים: אין כרגע מה ליישר מ-Monday (23.12).
    { key: "lecturers", entity: "Lecturer", fields: {}, create: null, enabled: false },
    {
      key: "customers",
      entity: "Account",
      fields: {},
      // לקוח חדש נוצר "בהקמה", כמו לקוח חדש במערכת.
      create: { name: "account_name", fields: { account_name: { field: "account_name" } }, defaults: { account_status: "initial" } },
      enabled: true,
    },
    {
      key: "sales",
      entity: "Opportunity",
      fields: { job_title: { to: "contact", field: "job_title", enumName: "job_title" } },
      create: null,
      enabled: true,
    },
    {
      key: "lectures",
      entity: "Opportunity",
      fields: {
        requester_name: { to: "record", field: "requester_name", noContact: true },
        audience_description: { to: "record", field: "audience_description" },
      },
      create: null,
      enabled: true,
    },
  ],
};

export const PULL_BOARD_KEYS = MONDAY_PULL.boards.map((b) => b.key);
export const pullTarget = (key, config = MONDAY_PULL) => config.boards.find((b) => b.key === key) || null;

// השדות שמותר לכתוב בכל ישות, לפי ההגדרות של הבורד. כל כתיבה נבדקת מול הרשימה הזו לפני שהיא יוצאת.
export function pullWritable(board) {
  const out = {};
  const add = (entity, field) => (out[entity] ||= new Set()).add(field);
  for (const def of Object.values(board.fields || {})) add(def.to === "contact" ? "Contact" : board.entity, def.field);
  for (const def of Object.values(board.create?.fields || {})) add(board.entity, def.field);
  for (const field of Object.keys(board.create?.defaults || {})) add(board.entity, field);
  return out;
}
