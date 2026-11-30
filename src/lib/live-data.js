// מאגר התצוגה בצד הלקוח — מתמלא מהשרת (adminLoadBoard) בכל טעינה של אזור הניהול.
// אין כאן נתוני דוגמה: כל עוד אין רשומות, הרשימות ריקות.

export const OPPORTUNITY_STATUSES = ["חדשה", "פרטים אושרו", "ממתין לתשובות", "מרצה נבחר", "אושרה", "בוצעה"];

// מערכים חיים: מתעדכנים במקום, כך שכל מי שייבא אותם רואה את הנתונים העדכניים.
export const lecturers = [];
export const rankedLecturers = [];
export const TOPIC_THEMES = [];

const ELIGIBLE = ["ready", "lecturer", "senior_lecturer"];
const byRank = (a, b) => b.lecturesDone - a.lecturesDone;

export function setLiveData({ lecturers: list = [], topicValues = [] }) {
  lecturers.splice(0, lecturers.length, ...list);
  rankedLecturers.splice(0, rankedLecturers.length, ...[...list].sort(byRank));
  TOPIC_THEMES.splice(0, TOPIC_THEMES.length, ...topicValues);
}

export const lecturerById = (id) => lecturers.find((l) => l.id === id);

// 3 המומלצים: מרצים שאפשר לשבץ, לפי התאמת נושא ואז כמות הרצאות.
export function recommendLecturers(opportunity, n = 3) {
  const topic = opportunity?.topic || "";
  return lecturers
    .filter((l) => ELIGIBLE.includes(l.stageKey))
    .map((l) => ({ l, match: l.topics.some((t) => topic.includes(t)) ? 1 : 0 }))
    .sort((a, b) => b.match - a.match || byRank(a.l, b.l))
    .slice(0, n)
    .map((s) => s.l);
}

// דירוג: ספרה אחת אחרי הנקודה ומספר הדירוגים.
export function ratingText(l) {
  if (!l?.ratingCount) return "אין דירוג עדיין";
  return `${l.rating.toFixed(1)} (${l.ratingCount} דירוגים)`;
}