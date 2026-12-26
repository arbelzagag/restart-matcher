import { ARCHIVE_STATUS, CALENDAR_STATUS, DROP_TYPE_OPTIONS } from "@/lib/lectures";

// מצב מסך ״לוח הרצאות״ (תצוגה, מרצים, חודש, מסנני הארכיון ומיקום גלילה) — נשמר בדפדפן בלבד, ללא שדות במסד הנתונים.
// sessionStorage ולא localStorage: חזרה מעמוד פנייה מחזירה בדיוק לאותו מקום, אבל כניסה חדשה
// מתחילה מהיומן, בחודש הנוכחי ובלי מסננים ישנים שנשכחו.
const KEY = "restart:lectures:v2";
const VIEWS = ["calendar", "archive"];
const FORMATS = ["all", "physical", "virtual"];
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : []);

// cancelStage / dropType — רק כשהמצב ״בוטלו״: מתי בוטלו (after / before), וסוג הפנייה בתצוגת ״לפני שיבוץ״.
export const DEFAULT_ARCHIVE = {
  q: "", status: "all", includePlanned: false, from: "", to: "", format: "all", reasons: [], sort: "desc", page: 1,
  cancelStage: "after", dropType: "all",
};
export const DEFAULT_LECTURES_PREFS = { view: "calendar", lecturers: [], month: "", calStatus: "all", archive: DEFAULT_ARCHIVE, scroll: 0 };

export function readLecturesPrefs() {
  if (typeof window === "undefined") return DEFAULT_LECTURES_PREFS;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) || "{}");
    const a = saved.archive || {};
    return {
      view: VIEWS.includes(saved.view) ? saved.view : "calendar",
      lecturers: strings(saved.lecturers),
      month: /^\d{4}-\d{2}$/.test(saved.month || "") ? saved.month : "",
      calStatus: CALENDAR_STATUS.some((s) => s.key === saved.calStatus) ? saved.calStatus : "all",
      archive: {
        q: typeof a.q === "string" ? a.q.slice(0, 100) : "",
        status: ARCHIVE_STATUS.some((s) => s.key === a.status) ? a.status : "all",
        includePlanned: a.includePlanned === true,
        from: isDay(a.from) ? a.from : "",
        to: isDay(a.to) ? a.to : "",
        format: FORMATS.includes(a.format) ? a.format : "all",
        reasons: strings(a.reasons),
        sort: a.sort === "asc" ? "asc" : "desc",
        page: Number.isInteger(a.page) && a.page > 0 ? a.page : 1,
        cancelStage: a.cancelStage === "before" ? "before" : "after",
        dropType: DROP_TYPE_OPTIONS.some((t) => t.value === a.dropType) ? a.dropType : "all",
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
