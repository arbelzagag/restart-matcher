// העדפות מסך הדוחות — נשמרות בדפדפן (localStorage), כמו העדפות הלוח. בלי שדות חדשים במסד.
// כוללות: התקופה, ההשוואה, המסננים, אילו כרטיסים מוצגים ובאיזה סדר, ותצוגות שמורות.
import { PRESET_IDS, EMPTY_FILTERS } from "@/lib/reports";

const KEY = "restart:reports:v1";

// כל הכרטיסים האפשריים. kind: מספר מרכזי (kpi) או חלק במסך (section).
export const CARDS = [
  { id: "held", kind: "kpi", label: "הרצאות שהתקיימו" },
  { id: "newInquiries", kind: "kpi", label: "פניות חדשות" },
  { id: "closeRate", kind: "kpi", label: "שיעור סגירה" },
  { id: "timeToAssign", kind: "kpi", label: "זמן מפנייה לאישור" },
  { id: "planned", kind: "kpi", label: "הרצאות מתוכננות" },
  { id: "revenue", kind: "kpi", label: "הכנסות" },
  { id: "rating", kind: "kpi", label: "דירוג ממוצע מהלקוחות" },
  { id: "cancelled", kind: "kpi", label: "הרצאות שבוטלו" },
  { id: "openPayments", kind: "kpi", label: "תשלומים פתוחים מלקוחות" },
  { id: "trend", kind: "section", label: "הרצאות לאורך זמן" },
  { id: "loss", kind: "section", label: "למה פניות לא יצאו לפועל" },
  { id: "cancels", kind: "section", label: "מי ביטל הרצאות" },
  { id: "lecturers", kind: "section", label: "מרצים" },
  { id: "categories", kind: "section", label: "פניות לפי סוג לקוח" },
  { id: "sources", kind: "section", label: "פניות לפי מקור" },
];
const CARD_IDS = CARDS.map((c) => c.id);
const DEFAULT_ORDER = ["held", "newInquiries", "closeRate", "timeToAssign", "trend", "loss", "cancels", "lecturers"];

export const DEFAULT_VIEW = { preset: "this_month", custom: null, compare: "previous", filters: EMPTY_FILTERS, grain: "auto", order: DEFAULT_ORDER };

// תצוגות מוכנות — אפשר לעבור ביניהן בלחיצה, ולשמור תצוגות נוספות.
export const BUILT_IN_VIEWS = [
  { id: "monthly", name: "סיכום חודשי", builtIn: true, state: { ...DEFAULT_VIEW } },
  { id: "quarterly", name: "דוח רבעוני להנהלה", builtIn: true, state: { ...DEFAULT_VIEW, preset: "this_quarter", compare: "last_year", order: ["held", "newInquiries", "closeRate", "revenue", "trend", "lecturers"] } },
  { id: "yearly", name: "סיכום שנתי", builtIn: true, state: { ...DEFAULT_VIEW, preset: "this_year", compare: "previous", grain: "month", order: ["held", "newInquiries", "revenue", "rating", "trend", "categories", "sources", "lecturers"] } },
];

export const DEFAULT_PREFS = { view: DEFAULT_VIEW, activeViewId: "monthly", yearStart: 1, savedViews: [] };

const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

// ערך שמור שאינו תקף חוזר לברירת המחדל, שדה אחר שדה.
export function sanitizeView(v = {}) {
  const order = Array.isArray(v.order) ? [...new Set(v.order.filter((id) => CARD_IDS.includes(id)))] : DEFAULT_ORDER;
  const filters = { ...EMPTY_FILTERS };
  for (const k of Object.keys(EMPTY_FILTERS)) if (typeof v.filters?.[k] === "string") filters[k] = v.filters[k].slice(0, 64);
  return {
    preset: PRESET_IDS.includes(v.preset) || v.preset === "custom" ? v.preset : DEFAULT_VIEW.preset,
    custom: v.custom && isDay(v.custom.start) && isDay(v.custom.end) ? { unit: ["month", "quarter", "year", "rolling12", "custom"].includes(v.custom.unit) ? v.custom.unit : "custom", start: v.custom.start, end: v.custom.end } : null,
    compare: ["previous", "last_year", "none"].includes(v.compare) ? v.compare : "previous",
    filters,
    grain: ["auto", "week", "month", "quarter"].includes(v.grain) ? v.grain : "auto",
    order: order.length ? order : DEFAULT_ORDER,
  };
}

export function sanitizePrefs(saved = {}) {
  const savedViews = Array.isArray(saved.savedViews)
    ? saved.savedViews
        .filter((x) => x && typeof x.id === "string" && typeof x.name === "string" && x.name.trim())
        .slice(0, 30)
        .map((x) => ({ id: x.id.slice(0, 40), name: x.name.trim().slice(0, 60), state: sanitizeView(x.state) }))
    : [];
  const ids = [...BUILT_IN_VIEWS, ...savedViews].map((x) => x.id);
  return {
    view: sanitizeView(saved.view || DEFAULT_VIEW),
    activeViewId: ids.includes(saved.activeViewId) ? saved.activeViewId : null,
    yearStart: saved.yearStart === 9 ? 9 : 1,
    savedViews,
  };
}

export function readReportPrefs() {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    return sanitizePrefs(JSON.parse(window.localStorage.getItem(KEY) || "{}"));
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writeReportPrefs(prefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // אחסון חסום — המסך עובד, רק בלי לזכור את הבחירות.
  }
}

// הזזת כרטיס אחד מקום קדימה (-1) או אחורה (+1) ברשימת הכרטיסים מאותו סוג.
export function moveCard(order, id, dir) {
  const kind = CARDS.find((c) => c.id === id)?.kind;
  const same = order.filter((x) => CARDS.find((c) => c.id === x)?.kind === kind);
  const i = same.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= same.length) return order;
  const a = order.indexOf(same[i]);
  const b = order.indexOf(same[j]);
  const next = [...order];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}
