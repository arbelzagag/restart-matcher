// ── חלק 4, סנכרון שוטף: ההגדרות. נתונים בלבד, כדי שאפשר יהיה לערוך אותם בעתיד מפאנל השליטה. ──
// בזוגות המקושרים בלבד: שדה ש-Base44 קובע בו נדחף ל-Monday (כמו בחלק 2). שדה ששני הצדדים עורכים
// עובר מהצד ששינה לצד השני, לפי זיכרון הסנכרון האחרון (MondaySyncState). שינוי בשני הצדדים — מוחזק להחלטה.
// pull: איך ערך מ-Monday נכתב ל-Base44, לכל שדה ששני הצדדים עורכים. שדה בלי pull לא נמשך, ומוחזק כשהוא השתנה ב-Monday.
//   field  — השדה שנכתב.
//   to       — "contact": לאיש הקשר של הרשומה (contactKey של הבורד); "account": ללקוח שלה (accountKey). אחרת — לרשומה עצמה.
//   orRecord — כשאין איש קשר: השדה ברשומה עצמה. בלעדיו — מוחזק.
//   labels   — תווית ב-Monday ← ערך ב-Base44. enumName — תווית ← מפתח ברשימה של Base44. תווית בלי התאמה אחת בדיוק לא נמשכת.
//   split: "date_time" + timeField — תאריך ושעה ב-Monday ← שדה תאריך ושדה שעה.
//   unlessCoords — לא נמשך לפנייה שיש לה קואורדינטות (הן היו נשארות של הכתובת הקודמת).
// ערך לא תקין (למשל טלפון) לא עובר בשום כיוון: מוחזק עד שמתקנים אותו.
// מחיקה לא עוברת בשום כיוון בשלב הזה: שדה שהתרוקן בצד אחד מוחזק להחלטה.
// יצירת פריטים ורשומות חדשים נשארת בכרטיסי הדחיפה והיישור (חלקים 2–3).
import { STAGE_LABELS } from "@/lib/monday/shadow/lecturers";

const labelsToKey = (byKey) => Object.fromEntries(Object.entries(byKey).flatMap(([key, labels]) => labels.map((l) => [l, key])));

export const MONDAY_SYNC = {
  // מי מכריע בהתנגשות (השתנה בשני הצדדים, או שאין זיכרון לשדה ושני הצדדים מלאים): "base44" או "monday".
  // הוחלט 24.12: Base44, כי העבודה השוטפת נעשית בו. אפשר לקבוע אחרת לבורד מסוים (conflict בבורד).
  // "monday": ערך מ-Monday נכתב רק בשדות שיש להם pull, ורק אם Base44 מקבל אותו. אחרת — מוחזק.
  conflict: "base44",
  // גודל מקסימלי לחלק של זיכרון (שורה בטבלה). ב-24.12 נשמרו 16,899 תווים, ו-35,537 נדחו ("exceeds the maximum allowed size").
  memoryPartChars: 12000,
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
    // לא נמשכים עדיין, ומוחזקים כשהם משתנים ב-Monday: "סטטוס ליד" (שינוי שלב ב-Base44 עובר דרך כללי האפליקציה והאוטומציות),
    // "סוג גוף" (כמו בלקוחות), "ערכים" (בחירה מרובה), "מיקום במפה", "תאריך לפולואפ" (ב-Monday בלי שעה), ושדה המרצה (בהחלטה).
    {
      key: "sales",
      entity: "Opportunity",
      contactKey: "requester_contact_id",
      accountKey: "account_id",
      enabled: true,
      pull: {
        requester_name: { field: "full_name", to: "contact", orRecord: "requester_name" },
        requester_phone: { field: "phone", to: "contact", orRecord: "requester_phone" },
        requester_email: { field: "email", to: "contact", orRecord: "requester_email" },
        job_title: { field: "job_title", to: "contact", enumName: "job_title" },
        registration_number: { field: "registration_number", to: "account" },
        requested_date: { field: "requested_date", timeField: "requested_time", split: "date_time" },
        requested_address: { field: "requested_location", unlessCoords: true },
        event_purpose: { field: "event_purpose" },
        audience_description: { field: "audience_description" },
        attendees_range: { field: "attendees_range", enumName: "attendees_range" },
        quoted_amount: { field: "quoted_amount" },
        lead_source: { field: "lead_source", enumName: "lead_source" },
        loss_reason: { field: "loss_reason", enumName: "loss_reason" },
        is_volunteer: { field: "is_volunteer", labels: { בהתנדבות: true, בתשלום: false } },
        internal_notes: { field: "internal_notes" },
      },
    },
    { key: "lectures", entity: "Opportunity", enabled: true, pull: { actual_attendees: { field: "actual_attendees" } } },
  ],
};

export const SYNC_BOARD_KEYS = MONDAY_SYNC.boards.map((b) => b.key);
export const syncTarget = (key, config = MONDAY_SYNC) => config.boards.find((b) => b.key === key) || null;
export const conflictOf = (target, config = MONDAY_SYNC) => target?.conflict || config.conflict || "base44";

// מה מותר לסנכרון לכתוב ב-Base44 בבורד הזה: { ישות: Set(שדות) }.
export function syncWritable(target) {
  const out = {};
  const add = (entity, field) => field && (out[entity] ||= new Set()).add(field);
  for (const def of Object.values(target?.pull || {})) {
    const entity = def.to === "contact" ? "Contact" : def.to === "account" ? "Account" : target.entity;
    add(entity, def.field);
    add(entity, def.timeField);
    add(target.entity, def.orRecord);
  }
  return out;
}
