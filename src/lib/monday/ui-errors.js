// ── שגיאה מקריאה לשרת ← הודעה לכרטיסי Monday. ──
// כשהתשובה לא הגיעה (דף HTML במקום תשובה, למשל כשהתצוגה המקדימה נטענת מחדש, או ניתוק), אי אפשר לדעת אם הפעולה בוצעה.
// אחרי כתיבה זה אומר: ייתכן שנכתב, ולכן מרעננים ומריצים תצוגה מקדימה, שמציגה רק מה שעוד לא נכתב.
const LOST = /<!doctype html|<html|failed to fetch|networkerror|load failed|network request failed|unexpected token '?<|is not valid json/i;

export const lostResponse = (error) => LOST.test(String(error?.message ?? error ?? ""));

export const LOST_AFTER_WRITE =
  "התשובה מהשרת לא הגיעה (כנראה התצוגה המקדימה נטענה מחדש). ייתכן שהכתיבה בוצעה, כולה או חלקה. רעננו את העמוד והריצו תצוגה מקדימה: היא תציג רק מה שעוד לא נכתב.";
export const LOST_READ = "התשובה מהשרת לא הגיעה (כנראה התצוגה המקדימה נטענה מחדש). רעננו את העמוד ונסו שוב.";

// write: האם הבקשה הייתה כתיבה. הודעה רגילה עוברת בלי תגיות HTML, ומקוצרת.
export function errorText(error, { write = false, fallback = "הפעולה נכשלה" } = {}) {
  if (lostResponse(error)) return write ? LOST_AFTER_WRITE : LOST_READ;
  const text = String(error?.message ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (text || fallback).slice(0, 400);
}
