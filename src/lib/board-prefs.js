// העדפות התצוגה של הלוח — נשמרות בדפדפן בלבד, ללא שדות במסד הנתונים.
const KEY = "restart:board:v1";

export const DEFAULT_PREFS = { filter: "all", query: "", collapsed: {}, range: 30, scroll: 0, lanes: {} };

export function readBoardPrefs() {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    return { ...DEFAULT_PREFS, ...saved, collapsed: saved.collapsed || {}, lanes: saved.lanes || {} };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writeBoardPrefs(patch) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readBoardPrefs(), ...patch }));
  } catch {
    // אחסון חסום — הלוח ממשיך לעבוד ללא שמירת העדפות.
  }
}

// מיקום הגלילה בכל רשימת פניות (לפי הסטטוס של תת־הקטגוריה).
export function readLaneScroll() {
  const lanes = {};
  document.querySelectorAll("[data-board-lane]").forEach((el) => {
    lanes[el.getAttribute("data-board-lane")] = el.scrollTop;
  });
  return lanes;
}