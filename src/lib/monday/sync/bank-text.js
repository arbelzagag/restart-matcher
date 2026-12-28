// ── פרטי הבנק של מרצה כשורת טקסט אחת, לעמודה "פרטי חשבון בנק" ב-Monday (החלטה 7; הפורמט אושר במסמך). ──
// 28.12: Base44 גובר תמיד — העמודה ב-Monday זהה לשורה מ-Base44, וריקה כשאין פרטים (ראו shadow/lecturers).
// הפורמט מוגדר כנתונים (BANK_TEXT), והפונקציה מקבלת אותו כפרמטר, כך שאפשר לשנות אותו בהמשך בלי לשנות לוגיקה.
// דוגמה: "בעל החשבון: … | בנק: … | סניף: 123 (שם הסניף) | חשבון: …".
// פרטי בנק רגישים: הפונקציה רצה רק בשרת, והטקסט לא נכנס לדוח הצל (שם מוצג רק אם מולא).
import { textKey } from "@/lib/monday/shadow/values";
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

// טביעה של טקסט (64 ביט), כדי שהסנכרון ישווה את התוכן בשני הצדדים בלי להעביר אותו. הטקסט מנורמל כמו בקריאה
// מ-Monday (textKey), כך ששורה שנכתבה מכאן נקראת כזהה. בשרת בלבד: לא נכנסת לדוח ולא לתוצאות. null לטקסט ריק.
export function textSig(text) {
  const s = textKey(text);
  if (!s) return null;
  let a = 5381;
  let b = 2166136261;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = ((a << 5) + a + c) >>> 0;
    b = Math.imul(b ^ c, 16777619) >>> 0;
  }
  return `b${a.toString(16).padStart(8, "0")}${b.toString(16).padStart(8, "0")}`;
}

// הטביעה של השורה שהסנכרון יכתוב למרצה הזה, או null כשאין פרטים.
export const bankSig = (lecturer, format = BANK_TEXT) => textSig(bankText(lecturer, format));
