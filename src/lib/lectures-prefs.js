import { CALENDAR_STATUS, LECTURE_TABS } from "@/lib/lectures";
import { CLOSE_GROUPS, LOSS_REASONS } from "@/lib/close-reasons";

// מצב מסך ״הרצאות״ (לשונית, מרצים, חודש, מסנני הרשימות ומיקום גלילה) — נשמר בדפדפן בלבד, ללא שדות במסד הנתונים.
// sessionStorage ולא localStorage: חזרה מעמוד פנייה מחזירה בדיוק לאותו מקום, אבל כניסה חדשה
// מתחילה מהיומן, בחודש הנוכחי ובלי מסננים ישנים שנשכחו.
const KEY = "restart:lectures:v3";
const VIEWS = LECTURE_TABS.map((t) => t.key);
const FORMATS = ["all", "physical", "virtual"];
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []);

// group / reason — רק ב״לא יצאו לפועל״: קבוצת סיבות וסיבה אחת.
// completed — רק ב״התקיימו״: להציג רק הרצאות שהושלמו (הלקוח שילם / הטיפול הסתיים).
export const DEFAULT_FILTERS = { q: "", from: "", to: "", format: "all", group: "all", reason: "all", completed: false, sort: "desc", page: 1 };
export const DEFAULT_LECTURES_PREFS = { view: "calendar", lecturers: [], month: "", calStatus: "all", filters: DEFAULT_FILTERS, scroll: 0 };

export function readLecturesPrefs() {
  if (typeof window === "undefined") return DEFAULT_LECTURES_PREFS;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) || "{}");
    const a = saved.filters || {};
    return {
      view: VIEWS.includes(saved.view) ? saved.view : "calendar",
      lecturers: strings(saved.lecturers),
      month: /^\d{4}-\d{2}$/.test(saved.month || "") ? saved.month : "",
      calStatus: CALENDAR_STATUS.some((s) => s.key === saved.calStatus) ? saved.calStatus : "all",
      filters: {
        q: typeof a.q === "string" ? a.q.slice(0, 100) : "",
        from: isDay(a.from) ? a.from : "",
        to: isDay(a.to) ? a.to : "",
        format: FORMATS.includes(a.format) ? a.format : "all",
        group: CLOSE_GROUPS.some((g) => g.key === a.group) ? a.group : "all",
        reason: LOSS_REASONS.includes(a.reason) ? a.reason : "all",
        completed: a.completed === true,
        sort: a.sort === "asc" ? "asc" : "desc",
        page: Number.isInteger(a.page) && a.page > 0 ? a.page : 1,
      },
      scroll: Number(saved.scroll) || 0,
    };
  } catch {
    return DEFAULT_LECTURES_PREFS;
  }
}

export function writeLecturesPrefs(patch) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...readLecturesPrefs(), ...patch }));
  } catch {
    // אחסון חסום — המסך ממשיך לעבוד ללא שמירת מצב.
  }
}