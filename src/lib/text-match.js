// השוואת חיפוש אחידה לכל האפליקציה — ללא תלות באותיות גדולות/קטנות.
export const normalizeText = (v) => String(v ?? "").trim().toLocaleLowerCase();

// האם הטקסט מכיל את מחרוזת החיפוש. חיפוש ריק תמיד מתאים.
export function textMatch(haystack, query) {
  const q = normalizeText(query);
  return !q || normalizeText(haystack).includes(q);
}

// ביטוי לחיפוש התאמה מלאה בשרת (ללא תלות ברישיות), עם בריחה מתווים מיוחדים.
export const exactInsensitive = (value) => ({
  $regex: `^${String(value).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
  $options: "i",
});