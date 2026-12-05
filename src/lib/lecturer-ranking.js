// מנגנון הדירוג המרכזי: אותה חוקיות לכל מועמד, בלי קשר למקור הבחירה.
// ציון משוקלל (פנימי, לא מוצג): 70% התאמת ערכים + 30% הוגנות.
// התאמה = חלק הערכים התואמים מתוך הערכים שבחר הלקוח.
// הוגנות = פחות הרצאות שהתקיימו ב-12 החודשים האחרונים → ציון גבוה יותר; אפס הרצאות = ניקוד מלא.
// בשוויון: יותר התאמות, ואז פחות הרצאות.
// תאריך, מיקום וזמינות אינם חלק מהדירוג — הם נבדקים בשלב התיאום.
export const ELIGIBLE_STAGES = ["active"];
export const MEASUREMENT_MONTHS = 12;
export const MAX_CANDIDATES = 3;
const MATCH_WEIGHT = 0.7;
const FAIRNESS_WEIGHT = 0.3;

const norm = (s) => String(s || "").trim().toLowerCase();

export function scoreLecturer(lecturer, requestValues = [], maxDone = 0) {
  const wanted = new Set(requestValues.map(norm).filter(Boolean));
  const matched = [...new Set((lecturer.topics || []).filter((t) => wanted.has(norm(t))))];
  const done = lecturer.recentDone || 0;
  const match = wanted.size ? matched.length / wanted.size : 0;
  const fairness = maxDone > 0 ? 1 - done / maxDone : 1;
  return { matched, total: wanted.size, done, score: MATCH_WEIGHT * match + FAIRNESS_WEIGHT * fairness };
}

const compare = (a, b) =>
  b.score - a.score ||
  b.matched.length - a.matched.length ||
  a.done - b.done ||
  String(a.lecturer.name || "").localeCompare(String(b.lecturer.name || ""), "he");

// pool: קבוצת הייחוס לניקוד ההוגנות (ברירת מחדל — הרשימה עצמה).
// מחזיר: [{ lecturer, matched, total, done, score, position }].
export function rankLecturers(list, requestValues = [], pool = list) {
  const maxDone = Math.max(0, ...pool.map((l) => l.recentDone || 0));
  return list
    .map((lecturer) => ({ lecturer, ...scoreLecturer(lecturer, requestValues, maxDone) }))
    .sort(compare)
    .map((r, i) => ({ ...r, position: i + 1 }));
}

// חיווי קצר לניר: ״2 מתוך 3 ערכים תואמים · 4 הרצאות שהתקיימו ב־12 החודשים האחרונים״.
export function rankSummary({ matched, total, done }) {
  const m = total ? `${matched.length} מתוך ${total} ערכים תואמים` : "לא נבחרו ערכים ללקוח";
  const d = done === 1 ? "הרצאה אחת שהתקיימה" : `${done} הרצאות שהתקיימו`;
  return `${m} · ${d} ב־${MEASUREMENT_MONTHS} החודשים האחרונים`;
}