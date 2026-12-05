// מנגנון הדירוג המרכזי: אותה חוקיות לכל מועמד, בלי קשר למקור הבחירה.
// 1. יותר ערכים משותפים עם בחירת הלקוח = גבוה יותר.
// 2. בהתאמה זהה, פחות שיבוצים בתקופת המדידה = גבוה יותר.
export const ELIGIBLE_STAGES = ["ready", "lecturer", "senior_lecturer"];
export const MEASUREMENT_MONTHS = 12;
export const MAX_CANDIDATES = 3;

const norm = (s) => String(s || "").trim().toLowerCase();

export function scoreLecturer(lecturer, requestValues = []) {
  const wanted = new Set(requestValues.map(norm).filter(Boolean));
  const matched = (lecturer.topics || []).filter((t) => wanted.has(norm(t)));
  return { matched, assignments: lecturer.assignments ?? 0 };
}

const compare = (a, b) =>
  b.matched.length - a.matched.length ||
  a.assignments - b.assignments ||
  String(a.lecturer.name || "").localeCompare(String(b.lecturer.name || ""), "he");

// מחזיר את המרצים מדורגים: [{ lecturer, matched, assignments, position }].
export function rankLecturers(list, requestValues = []) {
  return list
    .map((lecturer) => ({ lecturer, ...scoreLecturer(lecturer, requestValues) }))
    .sort(compare)
    .map((r, i) => ({ ...r, position: i + 1 }));
}

// הסבר קצר לניר למה המרצה במקום הזה.
export function rankReason({ matched, assignments }) {
  const m = matched.length ? `${matched.length} ערכים תואמים` : "אין ערכים תואמים";
  return `${m}, ${assignments} שיבוצים ב-${MEASUREMENT_MONTHS} החודשים האחרונים`;
}