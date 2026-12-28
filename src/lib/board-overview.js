// ״השבוע״ ו״החודש״ בראש הלוח — חישוב מתוך נתוני הלוח שכבר נטענו. תצוגה בלבד, בלי שדות חדשים.
import { nowIL } from "@/lib/il-time";
import { daysUntil, nextActionOf } from "@/lib/next-action";
import { isFollowupDue, isUrgentCard } from "@/lib/board-cards";

const DAY_MS = 864e5;
const LETTERS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const NAMES = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const CLOSED = ["אושרה", "בוצעה"];

export const todayIL = () => nowIL().slice(0, 10);
export const fmtDay = (d) => String(d).slice(0, 10).split("-").reverse().join("/");
// מועד יצירה בלי אזור זמן נשמר כ-UTC — היום נקבע לפי שעון ישראל.
export const createdDayIL = (s) => {
  if (!s) return "";
  const t = new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);
  return Number.isNaN(t.getTime()) ? "" : nowIL(t).slice(0, 10);
};

// הרצאה סגורה: שובץ מרצה (מתוכננת או שהתקיימה). מועד מבוקש: פנייה פתוחה עם מועד ועדיין בלי מרצה.
const isLecture = (o) => CLOSED.includes(o.status) && !!o.lecturer;
const byTime = (a, b) => (a.time || "99").localeCompare(b.time || "99");

// שבעת ימי השבוע הנוכחי, מראשון עד שבת.
export function weekOf(opps, today = todayIL()) {
  const base = Date.parse(`${today}T00:00:00Z`);
  const start = base - new Date(base).getUTCDay() * DAY_MS;
  return LETTERS.map((letter, i) => {
    const day = new Date(start + i * DAY_MS).toISOString().slice(0, 10);
    const onDay = opps.filter((o) => String(o.date || "").slice(0, 10) === day).sort(byTime);
    return {
      day,
      letter,
      name: NAMES[i],
      num: Number(day.slice(8)),
      isToday: day === today,
      events: onDay.filter((o) => isLecture(o) || (o.boardState === "open" && !o.lecturer)).map((o) => ({ o, closed: isLecture(o) })),
    };
  });
}

// משימות פתוחות: אותו כלל של המסנן ״דורשות טיפול״ והפעולה הבאה של כל פנייה, לפי מה שבוער קודם —
// שיבוץ בסיכון, הרצאה שצריך לתעד, מעקב שהגיע מועדו, מועד קרוב, ואז כל השאר לפי ותק.
const rankOf = (o) => (o.assignmentAtRisk ? 0 : o.status === "אושרה" ? 1 : isFollowupDue(o) ? 2 : isUrgentCard(o) ? 3 : 4);
export function tasksOf(opps) {
  return opps
    .filter((o) => o.boardState === "open" && (o.assignmentAtRisk || nextActionOf(o)?.needsNir))
    .sort((a, b) => rankOf(a) - rankOf(b) || (rankOf(a) === 3 ? daysUntil(a.date) - daysUntil(b.date) : 0) || String(a.createdDate).localeCompare(String(b.createdDate)))
    .map((o) => ({ o, risk: !!o.assignmentAtRisk, action: o.assignmentAtRisk ? "החלפת מרצה" : nextActionOf(o).action }));
}

// מוני החודש. assignedIds — פניות ששיבוצן נרשם החודש ביומן הפנייה (month-fns.js), או null עד שנטען.
// פנייה שנפתחה החודש וכבר יש לה מרצה — שובצה בהכרח החודש, גם אם נרשמה לפני שהיה יומן.
export function monthOf(opps, assignedIds, today = todayIL()) {
  const month = today.slice(0, 7);
  const isNew = (o) => createdDayIL(o.createdDate).slice(0, 7) === month;
  const lectures = opps.filter((o) => isLecture(o) && String(o.date || "").slice(0, 7) === month);
  const logged = assignedIds && new Set(assignedIds);
  return {
    created: opps.filter(isNew).length,
    assigned: logged ? opps.filter((o) => isLecture(o) && (isNew(o) || logged.has(o.id))).length : null,
    lectures: lectures.length,
    held: lectures.filter((o) => o.status === "בוצעה").length,
  };
}
