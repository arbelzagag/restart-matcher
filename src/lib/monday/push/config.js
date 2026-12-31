import { CONTACTS_BOARD, CONTACTS_ON, CUSTOMERS_PREFERRED_COLUMN, PREFERRED_ON } from "@/lib/monday/contacts-board";
import { FEEDBACK_BOARD, FEEDBACK_ON } from "@/lib/monday/feedback-board";

// ── שלב הדחיפה מ-Base44 ל-Monday: ההגדרות כנתונים, כדי שאפשר יהיה לנהל אותן בהמשך מפאנל שליטה. ──
// רק בורדי test_sync. בורד נפתח לדחיפה (enabled) אחרי שהבורד הקודם נבדק.
// columns: העמודות היחידות שמותר לכתוב אליהן בבורד ("name" = שם הפריט). עמודת base44 נכתבת רק ביצירת פריט.
// group: הקבוצה שבה נוצר פריט חדש. groupBy (לא חובה): הקבוצה לפי התווית שנכתבת בעמודת סטטוס; בלי התאמה — group.
// moveByStatus (לא חובה): גם פריט קיים עובר לקבוצה של הסטטוס שלו (לפי groupBy), אחרי כל סנכרון. רק בין הקבוצות
// שבהגדרות (group ו-groupBy): פריט שמישהו העביר לקבוצה אחרת לא זז.
// statusColumn (שלב 2, כלל 6): עמודת "סטטוס סנכרון". רק הסנכרון כותב בה (MONDAY_SYNC_STATUS ב-sync/config).
//   לא ב-columns, כי היא לא חובה: בורד בלי העמודה (או בלי התווית) — פשוט לא נכתבת, והכתיבה האחרת לא נחסמת.
// fileColumn (לא חובה): עמודת קבצים שמותר להעלות אליה (pushFileToItem). לא ב-columns: קובץ לא נכתב כמו ערך רגיל.
// notes: true — מותר לכתוב עדכון (update) על פריט בבורד (pushItemNote). רק בבורד ההרצאות, להודעה שהתקבל משוב.
export const MONDAY_PUSH = {
  maxPerRun: 100,
  // זמנים בהרצה אחת, מתחילת הבקשה (כולל קריאת התוכנית לפני הכתיבה). התשובה צריכה לחזור לפני שהפלטפורמה מנתקת
  // את הבקשה: אחרי ניתוק השרת ממשיך לכתוב ברקע, והכרטיס לא יודע מה נכתב.
  // timeBudgetMs: אחריו לא מתחילים שורה חדשה; השאר נדחף בהרצה הבאה.
  // verifyBeforeMs: האימות (קריאה חוזרת של הבורד) רץ רק אם עוד לא עבר הזמן הזה. אחרת מדלגים עליו, ומאמתים בתצוגה מקדימה.
  timeBudgetMs: 20000,
  verifyBeforeMs: 25000,
  boards: [
    {
      key: "lecturers",
      boardId: "18445214507",
      entity: "Lecturer",
      route: "lecturers",
      group: "topics",
      linkColumn: "link_mma9y5ft",
      statusColumn: "color_mmaf78v9",
      columns: ["name", "color_mm1ag645", "email_mm15yz7y", "phonevwhqmkrh", "text_mm15z74", "link_mma9y5ft",
        // כלל 8: פרטי חשבונית, אופני ההרצאה, שפות, אזורים.
        "text_mmaf3yv7", "dropdown_mmaf2ddk", "dropdown_mmaf6dgg", "dropdown_mmafp88m"],
      enabled: true,
    },
    {
      key: "customers",
      boardId: "18445214542",
      entity: "Account",
      route: "accounts",
      group: "topics",
      linkColumn: "link_mma97cwe",
      statusColumn: "color_mmaf882k",
      // הכתובת: עמודת הטקסט "כתובת (טקסט חופשי)". עמודת המיקום (location_mknytdr5) לא ברשימה.
      // "איש קשר מועדף" (25.12): נכנס לרשימה רק כשבורד אנשי הקשר והעמודה ידועים (contacts-board).
      columns: [
        "name", "text_mmaa2jd9", "text_mkpa4e2r", "color_mknzgba9", "dropdown_mknzbkh4", "text_mm847med", "phone_mm84z9xy", "email_mm841gj3", "color_mma9kks6",
        ...(PREFERRED_ON ? [CUSTOMERS_PREFERRED_COLUMN] : []),
        // כלל 8: טלפון הארגון, מייל הארגון, אתר.
        "phone_mmafktwh", "email_mmaftctg", "link_mmaf4rvq",
        "link_mma97cwe",
      ],
      enabled: true,
    },
    {
      key: "sales",
      boardId: "18445214468",
      entity: "Opportunity",
      route: "opportunities",
      // "עסקאות פעילות". פריט שנוצר כבר סגור עובר לקבוצה של הסגירה (לפי "סטטוס ליד").
      group: "group_mkzynz9p",
      groupBy: { column: "color_mm4ejcfb", groups: { "נסגר ניצחון": "group_mm4rkzgr", "נסגר הפסד": "group_title" } },
      linkColumn: "link_mma998hp",
      statusColumn: "color_mmafnz67",
      columns: [
        "name",
        "color_mm4ejcfb",
        "color_mm90azdf",
        "text_mm82t57y",
        "phone_mm4dy10j",
        "email_mm82b4x8",
        "color_mm4a4dck",
        "text_mm4hd9fj",
        "date_mm05sqtg",
        "location_mm25dmff",
        "text_mmaa3wq1",
        "text_mm3wa21r",
        "text_mm3wt601",
        "color_mm4cczwp",
        "dropdown_mm4dpygd",
        "number8ux47qea",
        "color_mm4dk8z9",
        "single_selecthw4nvsy",
        "color_mma9dpvb",
        "date_mm4mgqee",
        "long_text91jw4j1f",
        "board_relation_mm839djy",
        // "מספר פניה" (26.12).
        "numeric_mmad2p92",
        // "מרצה מבוקש" (שלב 2, כלל 5, החלטה 7): המרצה המבוקש, מ-Base44.
        "board_relation_mm30jj2k",
        // כלל 8: הערת סגירה, אופן ההרצאה, תאריך כניסת הליד (רק ביצירה).
        "long_text_mmafvmzk", "color_mmafpywv", "date_mm403ggc",
        "link_mma998hp",
      ],
      enabled: true,
    },
    {
      key: "lectures",
      boardId: "18445214577",
      entity: "Opportunity",
      route: "opportunities",
      // "הרצאות עתידיות- ריסטארט". הרצאה שהתקיימה, בוטלה או לא התקיימה נוצרת בקבוצה שלה (לפי "סטטוס").
      group: "topics",
      groupBy: { column: "color_mknyjkac", groups: { "התקיימה": "group_title", "בוטל": "group_mkp0nrwc", "לא התקיימה": "group_mkp0nrwc" } },
      // החלטת רפאל, 27.12: הרצאה ששוחזרה או שובצה מחדש חוזרת מ"הרצאות שבוטלו" ל"הרצאות עתידיות" — הסנכרון מעביר.
      moveByStatus: true,
      notes: true,
      linkColumn: "link_mma92g6a",
      statusColumn: "color_mmafyyyt",
      // "מכירת הרצאות" ו"פרויקטי גביה" (עמודות קשר) ועמודות הגבייה לא ברשימה: לא מסונכרנות בשלב הזה.
      columns: [
        "name",
        "color_mknyjkac",
        "date_mknyd0fd",
        "board_relation_mm1zq15n",
        "text_mm452s90",
        "color_mm0nga5b",
        "color_mm0f3eqm",
        "text_mkxrceae",
        "text_mkny4y1m",
        "phone_mm4s19h8",
        "email_mknytzh6",
        "board_relation_mknybj5j",
        "color_mkv4yqrp",
        "numeric_mkny11qr",
        "numeric_mm8cgwbs",
        "numeric_mkvty2vf",
        "color_mknywps0",
        "single_selected0mf8l",
        // "מספר פנייה" (26.12).
        "numeric_mmadh611",
        // כלל 8: אופן ההרצאה, סיבה שלא התקיימה, סכום שהתקבל, הערת תשלום.
        "color_mmafv13w", "color_mmafgz9n", "numeric_mmafhseq", "text_mmafsqg5",
        // כלל 7.
        "color_mknyd9vf", "date_mm6bze36",
        "link_mma92g6a",
      ],
      enabled: true,
    },
    // אנשי קשר (25.12): רק כשכל המזהים ידועים (contacts-board). כל העמודות של הבורד, כולל "לקוח".
    ...(CONTACTS_ON
      ? [
          {
            key: "contacts",
            boardId: String(CONTACTS_BOARD.id),
            entity: "Contact",
            route: "contacts",
            group: CONTACTS_BOARD.group,
            linkColumn: CONTACTS_BOARD.columns.link,
            statusColumn: "color_mmaf94zt",
            columns: ["name", ...Object.values(CONTACTS_BOARD.columns)],
            enabled: true,
          },
        ]
      : []),
    // משובים (31.12): רק כשכל המזהים ידועים (feedback-board). עמודת הקבצים בנפרד (fileColumn).
    ...(FEEDBACK_ON
      ? [
          {
            key: "feedback",
            boardId: String(FEEDBACK_BOARD.id),
            entity: "LectureFeedback",
            route: "feedbacks",
            group: FEEDBACK_BOARD.group,
            linkColumn: FEEDBACK_BOARD.columns.link,
            statusColumn: FEEDBACK_BOARD.status,
            fileColumn: FEEDBACK_BOARD.columns.files,
            columns: ["name", ...Object.entries(FEEDBACK_BOARD.columns).filter(([key, id]) => id && key !== "files").map(([, id]) => id)],
            enabled: true,
          },
        ]
      : []),
  ],
};

// כל הקבוצות שמותר ליצור בהן פריט בבורד.
export const pushGroups = (board) => [...new Set([board.group, ...Object.values(board.groupBy?.groups || {})])];

// העברת קבוצות לפי סטטוס (moveByStatus), לתוכנית הסנכרון: עמודת הסטטוס, הקבוצה לכל תווית, והקבוצות שמותר להעביר ביניהן.
export function groupMoves(board) {
  if (!board?.moveByStatus || !board.groupBy?.column) return null;
  const column = board.groupBy.column;
  return { column, of: (label) => groupFor(board, { [column]: { label } }), allowed: new Set(pushGroups(board)) };
}

// הקבוצה לפריט חדש, לפי הערכים שנכתבים בו.
export function groupFor(board, values) {
  const label = board.groupBy ? values?.[board.groupBy.column]?.label : null;
  return (label && board.groupBy.groups[label]) || board.group;
}

export const PUSH_BOARD_KEYS = MONDAY_PUSH.boards.map((b) => b.key);
export const pushTarget = (key, config = MONDAY_PUSH) => config.boards.find((b) => b.key === key) || null;

// כל העמודות שנשלחות חייבות להיות ברשימה של בורד פתוח (או עמודת "סטטוס סנכרון" שלו).
export function isPushTarget(boardId, columnIds, config = MONDAY_PUSH) {
  const board = config.boards.find((b) => b.enabled && b.boardId === String(boardId ?? ""));
  const list = [...(columnIds || [])].map(String);
  return Boolean(board) && list.length > 0 && list.every((c) => board.columns.includes(c) || (board.statusColumn && c === board.statusColumn));
}
