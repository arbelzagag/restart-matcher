// ── חלק 4, סנכרון שוטף: ההגדרות. נתונים בלבד, כדי שאפשר יהיה לערוך אותם בעתיד מפאנל השליטה. ──
// בזוגות המקושרים בלבד: שדה ש-Base44 קובע בו נדחף ל-Monday (כמו בחלק 2). שדה ששני הצדדים עורכים
// עובר מהצד ששינה לצד השני, לפי זיכרון הסנכרון האחרון (MondaySyncItem, שורה לכל זוג; MondaySyncState — הזיכרון הישן, לזוגות בלי שורה).
// שינוי בשני הצדדים — לפי כלל ההתנגשות (conflict).
// מי קובע (31.12): Base44, בכל העמודות. רק עמודות שנפתחו בעמוד הניהול עוברות גם מ-Monday ל-Base44 — ראו sync/columns.
// pull: איך ערך מ-Monday נכתב ל-Base44. משמש עמודה פתוחה, ואת ההשלמה החד-פעמית בקישור פריט לרשומה שנפתחה ממנו.
//   הגדרת pull לא פותחת עמודה לעריכה ב-Monday: את זה קובעים רק sync/columns והמנהל.
//   field  — השדה שנכתב.
//   to       — "contact": לאיש הקשר של הרשומה (contactKey של הבורד); "account": ללקוח שלה (accountKey). אחרת — לרשומה עצמה.
//              contactKey של הלקוחות הוא preferred_contact_id: איש הקשר המועדף, שמחושב בדוח (contact-links), ולא שדה ב-Base44.
//   orRecord — כשאין איש קשר: השדה ברשומה עצמה. בלעדיו — מוחזק.
//   labels   — תווית ב-Monday ← ערך ב-Base44. enumName — תווית ← מפתח ברשימה של Base44. תווית בלי התאמה אחת בדיוק לא נמשכת.
//   many     — רשימת תוויות ← רשימת מפתחות (עם enumName). תוויות שאין להן ערך ב-Base44 לא נמשכות.
//   split: "date_time" + timeField — תאריך ושעה ב-Monday ← שדה תאריך ושדה שעה.
//   unlessCoords — לא נמשך לפנייה שיש לה קואורדינטות (הן היו נשארות של הכתובת הקודמת).
// ערך לא תקין (למשל טלפון) לא עובר בשום כיוון: מוחזק עד שמתקנים אותו.
// מחיקה (החלטה 21): מחיקה ב-Base44 מוחקת גם ב-Monday — רק בשדות עם clearMonday (שדות של הרשומה עצמה), ורק ערך שסונכרן.
// מחיקה ב-Monday לא עוברת ל-Base44: הערך של Base44 נכתב חזרה (revert). חריג: עמודה פתוחה שהמתג "לאפשר גם מחיקה" דלוק בה.
// פריט חדש ב-Monday לרשומה בלי פריט: בשמירה ובכפתור הסנכרון (MONDAY_AUTO). רשומה חדשה ב-Base44 מפריט — רק בכרטיסי היישור (חלק 3).
import { CONTACTS_ON, PREFERRED_ON } from "@/lib/monday/contacts-board";
import { FEEDBACK_ON } from "@/lib/monday/feedback-board";
import { TICK_EVERY_MIN } from "@/lib/monday/sync/interval";

export const MONDAY_SYNC = {
  // מי מכריע בהתנגשות (השתנה בשני הצדדים, או שאין זיכרון לשדה ושני הצדדים מלאים): "base44" או "monday".
  // הוחלט 24.12: Base44, כי העבודה השוטפת נעשית בו. אפשר לקבוע אחרת לבורד מסוים (conflict בבורד).
  // "monday": ערך מ-Monday נכתב רק בשדות שיש להם pull, ורק אם Base44 מקבל אותו. אחרת — מוחזק.
  conflict: "base44",
  // החלטה 4 (שלב 2, כלל 2): עריכה ב-Monday ש-Base44 לא מקבל — הערך של Base44 נכתב חזרה ל-Monday (כשיש כזה), ולא מוחזקת.
  // monday_invalid: ערך שלא נקרא (טלפון לא תקין, תווית לא מוכרת). label_unknown: תווית בלי ערך ב-Base44.
  // unsupported: סוג ערך שלא נקרא. base44_rule: כללי Base44 דוחים (בבדיקה היבשה). אפשר לקבוע אחרת לבורד (revert בבורד).
  // monday_cleared (החלטה 21): מחיקה ב-Monday לא עוברת ל-Base44 — הערך של Base44 נכתב חזרה.
  revert: ["monday_invalid", "label_unknown", "unsupported", "base44_rule", "monday_cleared"],
  // גודל מקסימלי לחלק של זיכרון (שורה בטבלה). ב-24.12 נשמרו 16,899 תווים, ו-35,537 נדחו ("exceeds the maximum allowed size").
  memoryPartChars: 12000,
  timeBudgetMs: 20000,
  // סנכרון בורד (כפתור): ליצירת פריטים יש לפחות הזמן הזה, גם כשהקריאה והעדכונים השתמשו בכל timeBudgetMs
  // (דוח החריגות, 29.12: נוצר פריט אחד בלחיצה; הוחלט עד 20 — createsPerRun).
  createBudgetMs: 12000,
  // תפיסה לפני יצירת פריט (claims.server): settleMs — המתנה לפני הבדיקה מי תפס ראשון. waitMs / pollMs — כמה מחכים
  // לסנכרון אחר שיוצר את אותה רשומה. staleMs — אחרי הזמן הזה תפיסה לא נחשבת (למשל תהליך שנעצר באמצע).
  createClaim: { settleMs: 500, waitMs: 12000, pollMs: 700, staleMs: 90000 },
  verifyBeforeMs: 25000,
  // הזיכרון הישן: שורות לכל בורד (בחלקים). נקרא רק לזוגות שעוד אין להם שורה ב-itemEntity, ונכתב רק כש-itemEntity לא קיימת.
  // אם שתי הישויות לא קיימות, הסנכרון רץ בלי זיכרון: ממלא רק שדות ריקים, ומחזיק כל שדה שמלא ושונה.
  stateEntity: "MondaySyncState",
  // הזיכרון לכל זוג (פריט ↔ רשומה): שורה לכל פריט. נכתב גם מהסנכרון בשמירה, בלי לגעת בשורות של זוגות אחרים.
  itemEntity: "MondaySyncItem",
  // כמה שורות זיכרון נקראות לבורד. יותר מזה — הזיכרון לא זמין (לא מכריעים לפי זיכרון חלקי).
  itemRowsMax: 2000,
  boards: [
    {
      key: "lecturers",
      entity: "Lecturer",
      enabled: true,
      // שלב 2 (29.12): "מייל" ו"שלב" — Base44 קובע (החלטה 9, ששת השדות), ולכן לא נמשכים.
      pull: {
        full_name: { field: "full_name" },
        phone: { field: "phone" },
      },
    },
    // "פרטי / חברה" — Base44 קובע (החלטה 6): לא נמשך, ועריכה ב-Monday מוחזרת.
    {
      key: "customers",
      entity: "Account",
      contactKey: "preferred_contact_id",
      enabled: true,
      pull: {
        account_name: { field: "account_name" },
        registration_number: { field: "registration_number" },
        address: { field: "address" },
        website_domain: { field: "website_domain" },
        industry: { field: "industry", enumName: "industry", many: true },
        contact_name: { field: "full_name", to: "contact" },
        contact_phone: { field: "phone", to: "contact" },
        contact_email: { field: "email", to: "contact" },
      },
    },
    // Base44 קובע, לא נמשכים, ועריכה ב-Monday מוחזרת (שלב 2, 29.12): "סטטוס ליד", "סוג גוף", "ערכים", "מיקום במפה" ו"תאריך לפולואפ"
    // (החלטה 6), ושדות שיש להם לוגיקה ב-Base44: "תאריך מבוקש להרצאה", "כתובת (טקסט)", "מחיר פוטנציאלי", "סיבת הדחייה",
    // "הרצאה בהתנדבות". שדה המרצה — בכלל "מרצה מבוקש".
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
        event_purpose: { field: "event_purpose" },
        audience_description: { field: "audience_description" },
        attendees_range: { field: "attendees_range", enumName: "attendees_range" },
        lead_source: { field: "lead_source", enumName: "lead_source" },
        internal_notes: { field: "internal_notes" },
      },
    },
    { key: "lectures", entity: "Opportunity", enabled: true, pull: { actual_attendees: { field: "actual_attendees" }, is_accessible: { field: "is_accessible", labels: { "נגיש": true, "לא נגיש": false } } } },
    // אנשי קשר (25.12): פרטי איש הקשר בשני הכיוונים. "לקוח" לא נמשך (נקבע ב-Base44). רק כשכל המזהים ידועים (contacts-board).
    ...(CONTACTS_ON
      ? [
          {
            key: "contacts",
            entity: "Contact",
            enabled: true,
            pull: {
              full_name: { field: "full_name" },
              phone: { field: "phone" },
              email: { field: "email" },
              job_title: { field: "job_title", enumName: "job_title" },
              department: { field: "department" },
              contact_status: { field: "contact_status", enumName: "contact_status" },
            },
          },
        ]
      : []),
    // משובים (31.12): רק מ-Base44 ל-Monday, ולכן אין משיכה. רק כשכל המזהים ידועים (feedback-board).
    ...(FEEDBACK_ON ? [{ key: "feedback", entity: "LectureFeedback", enabled: true, pull: {} }] : []),
  ],
};

// ── שלב 2, כלל 6 (החלטות 1, 4): עמודת "סטטוס סנכרון" בכל בורד (statusColumn ב-push/config). רק הסנכרון כותב בה. ──
// פריט מקושר: "מסונכרן", או "שגיאת סנכרון" כש-Monday לא מקבל ערך מ-Base44 (errorReasons). עריכה ידנית בעמודה מוחזרת.
// נכתבת רק כשהיא שונה, באותה כתיבה של שאר השדות. פריט חדש מהסנכרון נוצר עם "מסונכרן".
// פריט לא מקושר: ברירת המחדל של העמודה ב-Monday ("לא מקושר"). הסנכרון לא כותב בו בשלב הזה.
// תווית שלא קיימת (או לא פעילה) בעמודה — לא נכתבת, והכתיבה האחרת לא נחסמת.
//   errorReasons — סיבות (שדה מוחזק, או ערך שלא נכתב) שבגללן הפריט "שגיאת סנכרון": ערך לא תקין, תווית שלא קיימת ב-Monday,
//                  פריט מקושר (לקוח, מרצה) שלא נמצא בבורד שלו.
// פנייה מפריט ב-Monday ("צור באפליקציה", שלב 2, החלטה 18): הבורדים שבהם אפשר לפתוח רשומה מפריט לא מקושר.
// הטופס של האפליקציה נפתח מלא מהפריט, ובשמירה הפריט מקושר לרשומה החדשה (לא נוצר פריט נוסף). בשלב הראשון רק מכירות.
// listMax: כמה פריטים לא מקושרים מוצגים ברשימה.
export const MONDAY_CREATE_FROM_ITEM = { boards: ["sales"], listMax: 200 };

export const MONDAY_SYNC_STATUS = {
  enabled: true,
  label: "סטטוס סנכרון",
  labels: { synced: "מסונכרן", unlinked: "לא מקושר", error: "שגיאת סנכרון", waiting: "ממתין להשלמת פרטים" },
  // פריט לא מקושר (שלב 2, החלטה 18): "ממתין להשלמת פרטים" כשחסר בו פרט חובה, ואחרת "לא מקושר". פרטי החובה לפי בורד,
  // כמו בפתיחת פנייה: שם הפריט תמיד, ובמכירות גם הטלפון. בורד שלא ברשימה — רק "לא מקושר".
  required: { sales: ["requester_phone"] },
  // כמה פריטים לא מקושרים מקבלים סטטוס בריצת בורד אחת (בהוספת העמודה לבורד קיים, השאר בריצות הבאות).
  unlinkedPerRun: 40,
  errorReasons: [
    "base44_invalid",
    "invalid_phone",
    "invalid_email",
    "invalid_number",
    "invalid_date",
    "label_missing",
    "label_inactive",
    "no_linked_item",
    "ambiguous_linked_item",
  ],
};

// ── משובים (31.12): מה שנוסף על הסנכרון הרגיל של הפריט, פעם אחת לכל משוב (feedback-extras.server). ──
//   files — התמונות והסרטונים שהלקוח העלה עולים לעמודת הקבצים של פריט המשוב, אחד אחד.
//   note  — עדכון עם הדירוג וקישור למשוב, על פריט ההרצאה בבורד ההרצאות (לא במכירות).
//   budgetMs — כמה זמן מעלים קבצים בסנכרון אחד (קובץ אחד לפחות). השאר — בריצות המתוזמנות הבאות, בלי לחכות ל-retryAfterMs.
//   maxCuts  — כמה פעמים מנסים קובץ שהתהליך נעצר באמצע ההעלאה שלו, לפני שמוותרים.
//   moreText — ההודעה כשנשארו קבצים. לפיה הריצה המתוזמנת יודעת להמשיך מיד.
export const MONDAY_FEEDBACK = { files: true, note: true, budgetMs: 15000, maxCuts: 3, moreText: "הקבצים של המשוב עוד עולים ל-Monday" };

// ── סנכרון אוטומטי (24.12): בכל שמירה בממשק, ובכפתור בראש כל מסך. בהמשך: ריצה מתוזמנת ו-webhook, על אותה לוגיקה. ──
// onSave: לכל בורד — האם שמירה בממשק מעדכנת את Monday (Base44 → Monday בלבד, כולל יצירת פריט לרשומה חדשה).
//   מה ש-Monday שינה לא נמשך בשמירה: הכפתור (ובהמשך הריצה המתוזמנת) מושך אותו, לפי אותם כללים.
// background: הסנכרון בשמירה רץ ברקע (waitUntil), והשמירה לא מחכה ל-Monday. false — השמירה מחכה, ושגיאה מוצגת כאזהרה.
// debounceMs: כמה לחכות אחרי שמירה לפני הסנכרון, כדי ששמירות של אותה פעולה (למשל פנייה, לקוח ואיש קשר) יסונכרנו יחד.
// stuckMs: כמה זמן בורד אחד יכול לרוץ ברקע לפני שהריצה נחשבת תקועה (השרת קטע אותה), והשמירה הבאה פותחת ריצה חדשה.
// createsOnSave / createsPerRun: יצירת פריט ב-Monday לרשומה שאין לה פריט. בכפתור — עד createsPerRun בכל לחיצה.
// structureCacheMs: כמה זמן משתמשים במבנה בורד (תוויות) שכבר נקרא, כדי לחסוך קריאות ל-Monday.
// fanOutMax: כמה פניות של לקוח או של איש קשר מסונכרנות כשהלקוח או איש הקשר משתנים.
export const MONDAY_AUTO = {
  onSave: { lecturers: true, customers: true, contacts: CONTACTS_ON, sales: true, lectures: true, feedback: FEEDBACK_ON },
  background: true,
  debounceMs: 800,
  stuckMs: 90 * 1000,
  createsOnSave: true,
  createsPerRun: 20,
  structureCacheMs: 120000,
  fanOutMax: 50,
  // הסדר: בורד שאחרים מקשרים אליו (לקוחות, מרצים) קודם, כדי שפריט שנוצר יהיה קיים כשמקשרים אליו.
  // משובים אחרונים: הם מקשרים להרצאה, ללקוח ולמרצה.
  order: ["lecturers", "customers", "contacts", "sales", "lectures", "feedback"],
  // לקוחות ואנשי קשר מקשרים זה לזה ("איש קשר מועדף" ו"לקוח"): כשנוצר פריט באנשי קשר, הלקוחות של אותה שמירה מסונכרנים שוב,
  // כדי שהקישור לפריט החדש ייכתב (בסיבוב הראשון הפריט עוד לא היה קיים). בלי עמודת "איש קשר מועדף" — אין מה לקשר.
  relinkAfterCreate: PREFERRED_ON ? { contacts: ["customers"] } : {},
  // כפתור סנכרון: מה שנמשך ל-Base44 עובר גם לבורדים האחרים של אותן רשומות. יותר מזה — לא עכשיו (הסנכרון הבא של כל בורד משלים).
  propagateMax: 50,
};

// ריצה מתוזמנת (Workflow של Base44, כל 5 דקות, קורא ל-/api/public-routes/monday-sync-tick).
// כל ריצה: קריאה אחת ליומן הפעילות של הבורדים ← רק הפריטים שהשתנו ב-Monday נקראים ומסונכרנים, בשני הכיוונים.
//   everyMin      — התדירות. ממנה נגזר (guardMs) כמה זמן השרת לא מריץ שוב, גם אם קראו לכתובת (היא ציבורית).
//   overlapMs     — כל ריצה קוראת גם קצת לפני הריצה המוצלחת הקודמת, כדי שלא יפוספס שינוי.
//   firstWindowMs — בריצה הראשונה: כמה אחורה. maxWindowMs — לכל היותר (אחרי הפסקה ארוכה — הכפתור משלים).
//   logLimit — אירועים לבורד בקריאה. יותר מזה, או יותר מ-narrowMax רשומות — קריאת הבורד כולו.
//   retryAfterMs / retryMax — רשומה עם שגיאה נוסית שוב, לכל היותר פעם בזמן הזה.
//   ignoreOwnEvents — לדלג על שינויים של בעל מפתח ה-API (ההד של הכתיבה שלנו). 28.12: למפתח יש משתמש ייעודי, ולכן פועל.
//   keySecret — אם הסוד מוגדר, הקריאה חייבת לשלוח אותו בכותרת x-api-key.
export const MONDAY_TICK = {
  enabled: true,
  boards: { lecturers: true, customers: true, contacts: true, sales: true, lectures: true, feedback: FEEDBACK_ON },
  everyMin: TICK_EVERY_MIN,
  overlapMs: 2 * 60 * 1000,
  firstWindowMs: 15 * 60 * 1000,
  maxWindowMs: 6 * 60 * 60 * 1000,
  logLimit: 500,
  narrowMax: 80,
  retryAfterMs: 60 * 60 * 1000,
  retryMax: 20,
  ignoreOwnEvents: true,
  keySecret: "MondaySyncTickKey",
  // רשת ביטחון לסנכרון בשמירה (דוח החריגות, 29.12): רשומות שנשמרו ב-Base44 בחלון של הריצה מסונכרנות שוב,
  // לפי כללי השמירה (כולל יצירת פריט). saves.settleMs — שמירה מהדקות האחרונות נשארת לסנכרון בשמירה שעוד רץ,
  // ונבדקת בריצה הבאה. saves.maxWindowMs — לכל היותר כמה אחורה. saves.perEntity — רשומות לכל ישות בכל ריצה.
  saves: { enabled: true, entities: ["Lecturer", "Account", "Contact", "Opportunity", ...(FEEDBACK_ON ? ["LectureFeedback"] : [])], settleMs: 2 * 60 * 1000, maxWindowMs: 60 * 60 * 1000, perEntity: 50 },
};

// רשימת בעיות הסנכרון (30.12, problems.server): מקור אחד לפאנל עתידי ולפעמון ההתראות. כרגע אין מסך ואין שליחה.
// bell — שליחה לפעמון של הצוות. כבוי. להפעלה צריך גם סוג התראה חדש ב-AdminNotification (שינוי סכמה, מול חן):
//   היום כל התראה שם חייבת פנייה, ובעיית סנכרון יכולה להיות גם של לקוח, מרצה או איש קשר.
// bellAfterMs — רק בעיה שנשארה פתוחה כל הזמן הזה, כדי לא להתריע על תקלה שנפתרת בניסיון הבא.
export const MONDAY_PROBLEMS = { bell: false, bellAfterMs: 60 * 60 * 1000, max: 200 };

// התראות מ-Monday (28.12): כל התראה היא "פעמון" — הפריט נקרא מחדש מ-Monday ומסונכרן לפי אותם כללים של הכפתור
// ושל הריצה המתוזמנת (syncChangedItems). הערך שבהתראה לא משמש, ולכן התראה כפולה או בסדר הפוך לא מזיקה.
// בינתיים ההתראות נמשכות מ-n8n (עמוד Monday, רק כשהוא פתוח). אחרי הפרסום — אותו טיפול להתראה שמגיעה ישירות.
//   enabled — false: ההתראות רק נשמרות ביומן, בלי סנכרון.
//   boards  — הבורדים שבהם התראה מפעילה סנכרון.
//   types   — אילו אירועים מפעילים סנכרון. "columns": רק בעמודה מסונכרנת (עמודת הקישור, או שדה שאינו create_only / undecided).
//             ארכוב ומחיקה (false): בלי פעולה בשלב הזה — החלטה 3 תיבנה בשלב הכללים. סוג שלא ברשימה — בלי פעולה.
//             העברה בין קבוצות (false): לא נדרשת (הוחלט 28.12), כי הקבוצה נגזרת מהסטטוס, ושינוי הסטטוס מפעיל סנכרון בעצמו.
//   ignoreOwnEvents — לדלג על שינויים של משתמש מפתח ה-API (ההד של הכתיבה של הסנכרון).
//   keyUserCacheMs  — כמה זמן זוכרים מי משתמש מפתח ה-API, כדי לא לשאול את Monday בכל משיכה.
export const MONDAY_EVENTS = {
  enabled: true,
  boards: { lecturers: true, customers: true, contacts: true, sales: true, lectures: true, feedback: FEEDBACK_ON },
  types: {
    update_column_value: "columns",
    update_name: "columns",
    create_pulse: true,
    restore_pulse: true,
    move_pulse_into_group: false,
    archive_pulse: false,
    delete_pulse: false,
  },
  ignoreOwnEvents: true,
  keyUserCacheMs: 10 * 60 * 1000,
};

// ── הסנכרון במסכים (החלטות 28.12). ──
//   listSyncBars — פסי הסנכרון ברשימות (לוח ראשי, לקוחות, מרצים): לתקופת הבדיקות בלבד.
//                  כשהסנכרון האוטומטי יעבוד ב-main — false, והפסים לא יוצגו.
//   syncNowLockMs — "סנכרון עכשיו" (בחלון של תגית "בעיה בסנכרון") ננעל אחרי לחיצה, כדי שלחיצות חוזרות לא יעמיסו על Monday.
//   recordSyncButton — כפתור "סנכרון עם Monday" ליד התגית, בפנייה, בכרטיס לקוח ובכרטיס מרצה: לתקופת הבדיקות בלבד (29.12),
//                      בלי נעילה, והתוצאה בהודעה קופצת. כשהסנכרון האוטומטי יעבוד ב-main — false, ונשארת רק התגית.
// afterSaveMs: הסנכרון אחרי שמירה רץ ברקע ונגמר כמה שניות אחריה. מתי לקרוא שוב את מצב הסנכרון של הרשומה הפתוחה.
// linksPollMs / linksPollForMs: תפריט "פתיחה ב-Monday" פתוח ויש בו בורד לא מקושר — כל כמה זמן בודקים שוב, ועד מתי.
export const MONDAY_UI = {
  listSyncBars: true,
  syncNowLockMs: 60 * 1000,
  recordSyncButton: true,
  afterSaveMs: [8 * 1000, 30 * 1000],
  linksPollMs: 5 * 1000,
  linksPollForMs: 60 * 1000,
};

// הבורדים של כל ישות, לכפתור בעמוד רשומה.
export const SYNC_RECORD_BOARDS ={ Lecturer: ["lecturers"], Account: ["customers"], Opportunity: ["sales", "lectures"] };
// הכפתור בעמוד רשומה, לפני הבורדים של הרשומה עצמה: הרשומות הקשורות בבורדים אחרים, כדי ששינוי שנעשה בהן ב-Monday ייקלט
// ויעבור משם הלאה. אנשי קשר (רק כשהבורד פתוח): של לקוח — השיוכים העכשוויים והראשי; של פנייה — המבקש/ת.
export const SYNC_RECORD_RELATED = { Lecturer: [], Account: CONTACTS_ON ? ["contacts"] : [], Opportunity: CONTACTS_ON ? ["contacts"] : [] };
// אחרי הבורדים של הרשומה: המשוב שהלקוח מילא על ההרצאה (מקשר לפריט ההרצאה, ולכן אחריו).
export const SYNC_RECORD_AFTER = { Lecturer: [], Account: [], Opportunity: FEEDBACK_ON ? ["feedback"] : [] };
// הכפתור בלוח הפניות: גם בורד אנשי הקשר, כי פרטי המבקש/ת בפנייה הם של איש הקשר, ובורד המשובים (אחרי ההרצאות).
export const DASHBOARD_SYNC_BOARDS = ["sales", "lectures", ...(CONTACTS_ON ? ["contacts"] : []), ...(FEEDBACK_ON ? ["feedback"] : [])];
// הבורדים של כפתור הסנכרון במסך הלקוחות. אנשי קשר — רק כשהבורד פתוח.
export const ACCOUNTS_SYNC_BOARDS = CONTACTS_ON ? ["customers", "contacts"] : ["customers"];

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
