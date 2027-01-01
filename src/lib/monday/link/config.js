import { CONTACTS_BOARD, CONTACTS_ON } from "@/lib/monday/contacts-board";
import { FEEDBACK_BOARD, FEEDBACK_ON } from "@/lib/monday/feedback-board";

// ── שלב הקישור הראשוני: הגדרות. ──
// הקישור נכתב רק בצד של Monday, בעמודת "base44" של הפריט: כתובת לרשומה ב-Base44.
// ב-Base44 לא נכתב כלום בשלב הזה: המסד משותף, וב-main עדיין רץ סנכרון מרצים לפי monday_item_id מול הבורד הקודם.
// ההגדרות כנתונים, כדי שפאנל השליטה יוכל להחליף אותן בהמשך בלי לשנות את הלוגיקה.
export const MONDAY_LINK = {
  // כתובת הבסיס בקישור (https בלבד): הכתובת הקבועה של האפליקציה, גם כשעובדים מתצוגה מקדימה — תצוגה מקדימה של
  // בראנץ' נמחקת במיזוג, והקישורים שנכתבו ממנה מפסיקים לעבוד. ריק = הכתובת של העמוד שממנו לוחצים.
  // כשהכתובת משתנה, הקישורים הקיימים מתעדכנים לבד בריצה המתוזמנת (sync/link-address.server).
  baseUrl: "https://restart-match-flow.base44.app",
  // העדכון הזה: כמה קישורים בקריאה אחת ל-Monday, ואחרי כמה זמן מנסים שוב בורד שנכשל.
  refreshBatch: 25,
  refreshRetryMs: 60 * 60 * 1000,
  // הטקסט שמוצג בתא ב-Monday.
  text: "Base44",
  maxPerRun: 200,
  // רק בורדי test_sync, ורק עמודת base44 שלהם. אלה הבורדים והעמודות היחידים שמותר לכתוב אליהם.
  // בורד נפתח לכתיבה (enabled) רק אחרי שהקישור בבורד הקודם נבדק. המרצים נבדקו (23.12, 30 מתוך 30), ולכן נפתחו השאר.
  boards: [
    { key: "lecturers", boardId: "18445214507", column: "link_mma9y5ft", route: "lecturers", nameField: "full_name", detailField: "email", enabled: true },
    { key: "customers", boardId: "18445214542", column: "link_mma97cwe", route: "accounts", nameField: "account_name", detailField: "registration_number", enabled: true },
    { key: "sales", boardId: "18445214468", column: "link_mma998hp", route: "opportunities", nameField: "opportunity_title", detailField: "requested_date", enabled: true },
    { key: "lectures", boardId: "18445214577", column: "link_mma92g6a", route: "opportunities", nameField: "opportunity_title", detailField: "requested_date", enabled: true },
    // אנשי קשר (25.12): רק כשכל המזהים ידועים (contacts-board).
    ...(CONTACTS_ON
      ? [{ key: "contacts", boardId: String(CONTACTS_BOARD.id), column: CONTACTS_BOARD.columns.link, route: "contacts", nameField: "full_name", detailField: "email", enabled: true }]
      : []),
    // משובים (31.12): רק כשכל המזהים ידועים (feedback-board).
    ...(FEEDBACK_ON
      ? [{ key: "feedback", boardId: String(FEEDBACK_BOARD.id), column: FEEDBACK_BOARD.columns.link, route: "feedbacks", nameField: "org_name", detailField: "lecture_date", enabled: true }]
      : []),
  ],
};

export const LINK_BOARD_KEYS = MONDAY_LINK.boards.map((b) => b.key);
export const linkTarget = (key, config = MONDAY_LINK) => config.boards.find((b) => b.key === key) || null;

// הבדיקה היחידה לפני כתיבה ל-Monday: בורד פתוח לכתיבה, ועמודת הקישור שלו בלבד.
export const isLinkTarget = (boardId, columnId, config = MONDAY_LINK) =>
  config.boards.some((b) => b.enabled && b.boardId === String(boardId ?? "") && b.column === String(columnId ?? ""));
