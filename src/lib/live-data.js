// מאגר התצוגה בצד הלקוח — מתמלא מהשרת (adminLoadBoard) בכל טעינה של אזור הניהול.
// אין כאן נתוני דוגמה: כל עוד אין רשומות, הרשימות ריקות.

import { rankLecturers } from "@/lib/lecturer-ranking";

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

// המומלצים: מרצים שאפשר לשבץ, לפי מנגנון הדירוג המרכזי.
export function recommendLecturers(opportunity, n = 3) {
  return rankLecturers(lecturers.filter((l) => ELIGIBLE.includes(l.stageKey)), opportunity?.valueNames || [])
    .slice(0, n)
    .map((r) => r.lecturer);
}