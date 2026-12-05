// מנגנון הדירוג המרכזי: אותה חוקיות לכל מועמד, בלי קשר למקור הבחירה.
// 1. יותר ערכים משותפים עם בחירת הלקוח = גבוה יותר.
// 2. בהתאמה זהה, פחות שיבוצים בתקופת המדידה = גבוה יותר.
// תאריך, מיקום וזמינות אינם חלק מהדירוג — הם נבדקים בשלב התיאום, אחרי שניר שולח בקשות זמינות.
export const ELIGIBLE_STAGES = ["ready", "lecturer", "senior_lecturer"];
export const MEASUREMENT_MONTHS = 12;
export const MAX_CANDIDATES = 3;

const norm = (s) => String(s || "").trim().toLowerCase();

// assignments: מספר, או null כשההיסטוריה חסרה (לא ידוע — לא אפס).
export function scoreLecturer(lecturer, requestValues = []) {
  const wanted = new Set(requestValues.map(norm).filter(Boolean));
  const matched = (lecturer.topics || []).filter((t) => wanted.has(norm(t)));
  return { matched, assignments: lecturer.assignments ?? null };
}

// בהתאמה זהה, מרצה עם ספירה לא ידועה ממוקם אחרי מי שהספירה שלו ידועה.
const countKey = (n) => (n === null ? Infinity : n);

const compare = (a, b) =>
  b.matched.length - a.matched.length ||
  countKey(a.assignments) - countKey(b.assignments) ||
  String(a.lecturer.name || "").localeCompare(String(b.lecturer.name || ""), "he");

// מחזיר את המרצים מדורגים: [{ lecturer, matched, assignments, position }].
export function rankLecturers(list, requestValues = []) {
  return list
    .map((lecturer) => ({ lecturer, ...scoreLecturer(lecturer, requestValues) }))
    .sort(compare)
    .map((r, i) => ({ ...r, position: i + 1 }));
}

export const assignmentsLabel = (n) => (n === null ? "לא ידוע" : String(n));

// הסבר קצר לניר למה המרצה במקום הזה.
export function rankReason({ matched, assignments }) {
  const m = matched.length ? `${matched.length} ערכים תואמים` : "אין ערכים תואמים";
  const a = assignments === null ? "מספר השיבוצים לא ידוע" : `${assignments} שיבוצים ב-${MEASUREMENT_MONTHS} החודשים האחרונים`;
  return `${m}, ${a}`;
}