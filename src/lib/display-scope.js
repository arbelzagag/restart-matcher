// היקף התצוגה בלוח הראשי ובמסך ״לוח הרצאות״ — תצוגה בלבד: שאר הנתונים נשמרים במערכת ואינם נמחקים.
// בשלב זה מוצגות רק הפניות של TEST ו-TEST1, ופניות שנוצרו מ-5.12.2026 והלאה (נתוני הדמו שיובאו מוסתרים).
// מקור אחד לשני המסכים: כדי להציג את כל הנתונים בכל המסכים יחד — מספיק ש-inDisplayScope תחזיר תמיד true.
const SHOWN_ORGS = ["test", "test1"];
const SHOWN_FROM = "2026-12-05";

export const inDisplayScope = (o) =>
  SHOWN_ORGS.includes(String(o.org || "").trim().toLowerCase()) || String(o.createdDate || "") >= SHOWN_FROM;
