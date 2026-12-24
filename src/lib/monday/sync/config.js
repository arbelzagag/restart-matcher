// ── חלק 4, סנכרון שוטף: ההגדרות. נתונים בלבד, כדי שאפשר יהיה לערוך אותם בעתיד מפאנל השליטה. ──
// בזוגות המקושרים בלבד: שדה ש-Base44 קובע בו נדחף ל-Monday (כמו בחלק 2). שדה ששני הצדדים עורכים
// עובר מהצד ששינה לצד השני, לפי זיכרון הסנכרון האחרון (MondaySyncState). שינוי בשני הצדדים — מוחזק להחלטה.
// pull: איך ערך מ-Monday נכתב ל-Base44, לכל שדה ששני הצדדים עורכים. שדה בלי pull לא נמשך, ומוחזק כשהוא השתנה ב-Monday.
//   field  — השדה שנכתב.
//   to     — "contact": לאיש הקשר של הרשומה (השדה שבו הוא נשמר: contactKey של הבורד). אחרת — לרשומה עצמה.
//   labels — תווית ב-Monday ← מפתח ב-Base44 (עמודת סטטוס). תווית שלא ברשימה לא נמשכת.
// ערך לא תקין (למשל טלפון) לא עובר בשום כיוון: מוחזק עד שמתקנים אותו.
// מחיקה לא עוברת בשום כיוון בשלב הזה: שדה שהתרוקן בצד אחד מוחזק להחלטה.
// יצירת פריטים ורשומות חדשים נשארת בכרטיסי הדחיפה והיישור (חלקים 2–3).
import { STAGE_LABELS } from "@/lib/monday/shadow/lecturers";

const labelsToKey = (byKey) => Object.fromEntries(Object.entries(byKey).flatMap(([key, labels]) => labels.map((l) => [l, key])));

export const MONDAY_SYNC = {
  timeBudgetMs: 20000,
  verifyBeforeMs: 25000,
  // הישות שבה נשמר הזיכרון. אם היא לא קיימת (או נמחקה), הסנכרון רץ בלי זיכרון: ממלא רק שדות ריקים, ומחזיק כל שדה שמלא ושונה.
  stateEntity: "MondaySyncState",
  boards: [
    {
      key: "lecturers",
      entity: "Lecturer",
      enabled: true,
      pull: {
        full_name: { field: "full_name" },
        email: { field: "email" },
        phone: { field: "phone" },
        lecturer_stage: { field: "lecturer_stage", labels: labelsToKey(STAGE_LABELS) },
      },
    },
    // "פרטי / חברה" ו"תחום עיסוק" עוד לא נמשכים (תוויות שממופות לכמה שדות, ובחירה מרובה): כשהם משתנים ב-Monday — מוחזקים.
    {
      key: "customers",
      entity: "Account",
      contactKey: "primary_contact_id",
      enabled: true,
      pull: {
        account_name: { field: "account_name" },
        registration_number: { field: "registration_number" },
        address: { field: "address" },
        contact_name: { field: "full_name", to: "contact" },
        contact_phone: { field: "phone", to: "contact" },
        contact_email: { field: "email", to: "contact" },
      },
    },
    // נפתח אחרי הלקוחות: 20 שדות, חלקם בחירה מרובה ומיקום.
    { key: "sales", entity: "Opportunity", contactKey: "requester_contact_id", enabled: false, pull: {} },
    { key: "lectures", entity: "Opportunity", enabled: true, pull: { actual_attendees: { field: "actual_attendees" } } },
  ],
};

export const SYNC_BOARD_KEYS = MONDAY_SYNC.boards.map((b) => b.key);
export const syncTarget = (key, config = MONDAY_SYNC) => config.boards.find((b) => b.key === key) || null;

// מה מותר לסנכרון לכתוב ב-Base44 בבורד הזה: { ישות: Set(שדות) }.
export function syncWritable(target) {
  const out = {};
  for (const def of Object.values(target?.pull || {})) {
    const entity = def.to === "contact" ? "Contact" : target.entity;
    (out[entity] ||= new Set()).add(def.field);
  }
  return out;
}
