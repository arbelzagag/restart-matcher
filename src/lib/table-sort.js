// מיון בלחיצה על שם עמודה: לחיצה ראשונה — הכיוון הטבעי של העמודה, שנייה — הפוך, שלישית — חזרה לסדר הרגיל.
export function nextSort(sort, key, first = "desc") {
  if (sort?.key !== key) return { key, dir: first };
  return sort.dir === first ? { key, dir: first === "asc" ? "desc" : "asc" } : null;
}

// valueOf מחזיר מספר, טקסט או ריק. ריק (למשל אין מועד) תמיד בסוף, בשני הכיוונים; 0 הוא מספר לכל דבר.
export function sortBy(rows, valueOf, dir) {
  const empty = (v) => v === "" || v === null || v === undefined;
  return [...rows].sort((a, b) => {
    const x = valueOf(a);
    const y = valueOf(b);
    if (empty(x) || empty(y)) return Number(empty(x)) - Number(empty(y));
    const d = typeof x === "number" ? x - y : String(x).localeCompare(String(y), "he");
    return dir === "asc" ? d : -d;
  });
}
