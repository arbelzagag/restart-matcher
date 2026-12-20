import { STATUS_KEYS } from "@/lib/lectures";

// מצב מסך ״לוח הרצאות״ (תצוגה, מסננים, חודש ומיקום גלילה) — נשמר בדפדפן בלבד, ללא שדות במסד הנתונים.
// sessionStorage ולא localStorage: חזרה מעמוד פנייה מחזירה בדיוק לאותו מקום, אבל כניסה חדשה
// מתחילה מהחודש הנוכחי ובלי מסננים ישנים שנשכחו.
const KEY = "restart:lectures:v1";
const VIEWS = ["list", "calendar"];

export const DEFAULT_LECTURES_PREFS = { view: "list", status: "all", lecturer: "", query: "", month: "", scroll: 0 };

export function readLecturesPrefs() {
  if (typeof window === "undefined") return DEFAULT_LECTURES_PREFS;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(KEY) || "{}");
    return {
      ...DEFAULT_LECTURES_PREFS,
      view: VIEWS.includes(saved.view) ? saved.view : "list",
      status: STATUS_KEYS.includes(saved.status) ? saved.status : "all",
      lecturer: typeof saved.lecturer === "string" ? saved.lecturer : "",
      query: typeof saved.query === "string" ? saved.query : "",
      month: /^\d{4}-\d{2}$/.test(saved.month || "") ? saved.month : "",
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
