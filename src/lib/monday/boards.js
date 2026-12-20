// רשימת הבורדים היחידה שמותר לקרוא ממנה או לכתוב אליה דרך Monday API.
// כל בקשה ל-Monday עוברת בבדיקה מול הרשימה הזו — אין דרך לפנות לבורד אחר.
export const ALLOWED_BOARD_IDS = [
  "18441119562",
  "18441119576",
  "18441120103",
  "18441122288",
  "18441122327",
  "18441122759",
];

// הבורד שאליו מחובר מאגר המרצים.
export const LECTURERS_BOARD_ID = "18441120103";
export const LECTURERS_BOARD_URL = `https://restart-ensemble.monday.com/boards/${LECTURERS_BOARD_ID}`;

export const isAllowedBoard = (boardId) => ALLOWED_BOARD_IDS.includes(String(boardId ?? ""));
// בורד «מכירת הרצאות» — מסונכרן עם הפניות במערכת. כרגע העותק (Duplicate of מכירת הרצאות), כי בבורד המקורי יש נתונים רגישים.
// מעבר לבורד המקורי: מחליפים כאן את המזהה ומוסיפים אותו ל-ALLOWED_BOARD_IDS. העמודות מזוהות לפי השם, כך שאין עוד מה לשנות.
export const SALES_BOARD_ID = "18441119562";
export const SALES_BOARD_URL = `https://restart-ensemble.monday.com/boards/${SALES_BOARD_ID}`;
