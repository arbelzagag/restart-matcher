// היקף התצוגה בלוח הראשי ובמסך ״לוח הרצאות״ — תצוגה בלבד: שאר הנתונים נשמרים במערכת ואינם נמחקים.
// בשלב זה מוצגות רק הפניות של TEST ו-TEST1, ופניות שנוצרו מ-5.12.2026 והלאה (נתוני הדמו שיובאו מוסתרים).
// מקור אחד לכל המסכים: הלוח מסנן בדפדפן (inDisplayScope), ולוח ההרצאות מסנן בשרת לפי אותם קבועים
// (scopeQuery ב-lectures.server.js). כדי להציג את כל הנתונים בכל המסכים יחד — SCOPE_ENABLED = false.
export const SCOPE_ENABLED = true;
export const SHOWN_ORGS = ["test", "test1"];
export const SHOWN_FROM = "2026-12-05";

export const inDisplayScope = (o) =>
  !SCOPE_ENABLED ||
  SHOWN_ORGS.includes(String(o.org || "").trim().toLowerCase()) ||
  String(o.createdDate || "") >= SHOWN_FROM;
