// ── שלב הדחיפה מ-Base44 ל-Monday: ההגדרות כנתונים, כדי שאפשר יהיה לנהל אותן בהמשך מפאנל שליטה. ──
// רק בורדי test_sync. בורד נפתח לדחיפה (enabled) אחרי שהבורד הקודם נבדק.
// columns: העמודות היחידות שמותר לכתוב אליהן בבורד ("name" = שם הפריט). עמודת base44 נכתבת רק ביצירת פריט.
// group: הקבוצה שבה נוצר פריט חדש.
export const MONDAY_PUSH = {
  maxPerRun: 100,
  boards: [
    {
      key: "lecturers",
      boardId: "18445214507",
      entity: "Lecturer",
      route: "lecturers",
      group: "topics",
      linkColumn: "link_mma9y5ft",
      columns: ["name", "color_mm1ag645", "email_mm15yz7y", "phonevwhqmkrh", "text_mm15z74", "link_mma9y5ft"],
      enabled: true,
    },
    {
      key: "customers",
      boardId: "18445214542",
      entity: "Account",
      route: "accounts",
      group: "topics",
      linkColumn: "link_mma97cwe",
      // הכתובת: עמודת הטקסט "כתובת (טקסט חופשי)". עמודת המיקום (location_mknytdr5) לא ברשימה.
      columns: ["name", "text_mmaa2jd9", "text_mkpa4e2r", "color_mknzgba9", "dropdown_mknzbkh4", "text_mm847med", "phone_mm84z9xy", "email_mm841gj3", "color_mma9kks6", "link_mma97cwe"],
      enabled: true,
    },
  ],
};

export const PUSH_BOARD_KEYS = MONDAY_PUSH.boards.map((b) => b.key);
export const pushTarget = (key, config = MONDAY_PUSH) => config.boards.find((b) => b.key === key) || null;

// כל העמודות שנשלחות חייבות להיות ברשימה של בורד פתוח.
export function isPushTarget(boardId, columnIds, config = MONDAY_PUSH) {
  const board = config.boards.find((b) => b.enabled && b.boardId === String(boardId ?? ""));
  const list = [...(columnIds || [])].map(String);
  return Boolean(board) && list.length > 0 && list.every((c) => board.columns.includes(c));
}
