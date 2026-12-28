// ── פרטי הבנק של מרצה כשורת טקסט אחת, לעמודה "פרטי חשבון בנק" ב-Monday (החלטה 7; הפורמט אושר במסמך). ──
// הפורמט מוגדר כנתונים (BANK_TEXT), והפונקציה מקבלת אותו כפרמטר, כך שאפשר לשנות אותו בהמשך בלי לשנות לוגיקה.
// דוגמה: "בעל החשבון: … | בנק: … | סניף: 123 (שם הסניף) | חשבון: …".
// פרטי בנק רגישים: הפונקציה רצה רק בשרת, והטקסט לא נכנס לדוח הצל (שם מוצג רק אם מולא).
export const BANK_TEXT = {
  board: "lecturers",
  column: "text_mm15z74",
  separator: " | ",
  parts: [
    { label: "בעל החשבון", field: "account_holder" },
    { label: "בנק", field: "bank_name" },
    // מספר הסניף, ובסוגריים שם הסניף (ב-Base44: עיר וכתובת).
    { label: "סניף", field: "bank_branch", detail: "bank_branch_name" },
    { label: "חשבון", field: "bank_account_number" },
  ],
};

const clean = (v) => String(v ?? "").trim().replace(/\s+/g, " ");

// השורה שנכתבת ל-Monday, או null כשאין אף פרט: אז לא כותבים (וגם לא מוחקים ב-Monday).
// חלק ריק מדולג. סניף בלי מספר ועם שם — רק השם.
export function bankText(lecturer, format = BANK_TEXT) {
  const parts = format.parts
    .map((p) => {
      const main = clean(lecturer?.[p.field]);
      const detail = p.detail ? clean(lecturer?.[p.detail]) : "";
      const value = main && detail ? `${main} (${detail})` : main || detail;
      return value ? `${p.label}: ${value}` : null;
    })
    .filter(Boolean);
  return parts.length ? parts.join(format.separator) : null;
}

// טביעה של השורה (לא התוכן), כדי שהסנכרון יזהה שהפרטים השתנו ב-Base44 בלי להעביר אותם (28.12).
// בשרת בלבד: לא נכנסת לדוח ולא לתוצאות. null כשאין שורה.
export function bankSig(lecturer, format = BANK_TEXT) {
  const text = bankText(lecturer, format);
  if (text === null) return null;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return `b${h.toString(16).padStart(8, "0")}`;
}
