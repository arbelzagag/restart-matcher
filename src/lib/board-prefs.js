import { FILTER_KEYS, CATEGORY_KEYS } from "@/lib/board-filters";

// העדפות התצוגה של הלוח — נשמרות בדפדפן בלבד (localStorage), ללא שדות במסד הנתונים.
const KEY = "restart:board:v1";
const RANGES = [30, 60, 90, 0];

export const DEFAULT_PREFS = { filter: "all", category: "all", query: "", collapsed: {}, range: 30, scroll: 0, lanes: {} };

// ערך שמור שאינו תקף עוד (למשל אחרי שינוי גרסה) חוזר לברירת המחדל; בחירה תקפה נשמרת כמו שהיא.
export function readBoardPrefs() {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || "{}");
    return {
      ...DEFAULT_PREFS,
      ...saved,
      filter: FILTER_KEYS.includes(saved.filter) ? saved.filter : "all",
      category: CATEGORY_KEYS.includes(saved.category) ? saved.category : "all",
      query: typeof saved.query === "string" ? saved.query : "",
      range: RANGES.includes(saved.range) ? saved.range : 30,
      collapsed: saved.collapsed || {},
      lanes: saved.lanes || {},
    };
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