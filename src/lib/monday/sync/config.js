// ── חלק 4, סנכרון שוטף: ההגדרות. נתונים בלבד, כדי שאפשר יהיה לערוך אותם בעתיד מפאנל השליטה. ──
// בזוגות המקושרים בלבד: שדה ש-Base44 קובע בו נדחף ל-Monday (כמו בחלק 2). שדה ששני הצדדים עורכים
// עובר מהצד ששינה לצד השני, לפי זיכרון הסנכרון האחרון (MondaySyncState). שינוי בשני הצדדים — מוחזק להחלטה.
// pull: איך ערך מ-Monday נכתב לרשומה ב-Base44, לכל שדה ששני הצדדים עורכים. שדה בלי pull לא נמשך, ומוחזק כשהוא השתנה ב-Monday.
//   field  — השדה ברשומה.
//   labels — תווית ב-Monday ← מפתח ב-Base44 (עמודת סטטוס). תווית שלא ברשימה לא נמשכת.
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
    // נפתחים אחרי שהמרצים נבדקו, כל בורד עם הגדרות המשיכה שלו.
    { key: "customers", entity: "Account", enabled: false, pull: {} },
    { key: "sales", entity: "Opportunity", enabled: false, pull: {} },
    { key: "lectures", entity: "Opportunity", enabled: false, pull: {} },
  ],
};

export const SYNC_BOARD_KEYS = MONDAY_SYNC.boards.map((b) => b.key);
export const syncTarget = (key, config = MONDAY_SYNC) => config.boards.find((b) => b.key === key) || null;
