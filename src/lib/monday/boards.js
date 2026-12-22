// רשימת הבורדים היחידה שמותר לקרוא ממנה או לכתוב אליה דרך Monday API.
// כל בקשה ל-Monday עוברת בבדיקה מול הרשימה הזו — אין דרך לפנות לבורד אחר.
export const ALLOWED_BOARD_IDS = [
  "18441119562",
  "18441119576",
  "18441120103",
  "18441122288",
  "18441122327",
  "18441122759",
  // זמני (בראנץ' קריאת המבנה, נמחק אחרי איסוף הנתונים): Duplicate of משובים הרצאות — נוסף לצורך קריאת המבנה בלבד.
  "18444588299",
  // זמני (אותו בראנץ'): בורדי ה-Subitems של הבורדים שלמעלה — המזהים לקוחים מהגדרות עמודת Subitems בכל בורד. לקריאה בלבד.
  "18441119565", // Subitems של מכירת הרצאות
  "18441119581", // Subitems של הרצאות
  "18441120105", // Subitems של רשימת מרצים
  "18441122292", // Subitems של תשלומים חודשיים מרצים
  "18441122330", // Subitems של גביה פרויקטים מרכז מרצים
  "18441122765", // Subitems של לקוחות משלמים
];

// הבורד שאליו מחובר מאגר המרצים.
export const LECTURERS_BOARD_ID = "18441120103";
export const LECTURERS_BOARD_URL = `https://restart-ensemble.monday.com/boards/${LECTURERS_BOARD_ID}`;

export const isAllowedBoard = (boardId) => ALLOWED_BOARD_IDS.includes(String(boardId ?? ""));