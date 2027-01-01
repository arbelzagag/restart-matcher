// העדפות מסך הדוחות — נשמרות בדפדפן (localStorage), כמו העדפות הלוח. בלי שדות חדשים במסד.
// כוללות: התקופה, המסננים, תחילת השנה, והדוחות ששמרו ("הדוחות שלי": שאלה + "הצג לפי" + סוג גרף, או ״דוח משלך״).
import { PRESET_IDS, EMPTY_FILTERS } from "@/lib/reports";
import { QUESTION_BY_ID } from "@/lib/report-questions";
import { sanitizeSpec } from "@/lib/report-builder";

const KEY = "restart:reports:v2";
const MAX_SAVED = 30;

export const DEFAULT_PREFS = { preset: "this_month", custom: null, filters: EMPTY_FILTERS, yearStart: 1, saved: [] };

const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const UNITS = ["month", "quarter", "year", "rolling12", "custom"];

// דוח שמור תקף רק אם השאלה קיימת; "הצג לפי" וסוג הגרף נבדקים מול מה שהשאלה מאפשרת.
export function sanitizeSaved(x) {
  if (!x || typeof x.id !== "string" || typeof x.name !== "string" || !x.name.trim()) return null;
  // ״דוח משלך״: ההגדרה המלאה (מדדים, פיצול, סינון, שמות וקבוצות).
  if (x.custom) return { id: x.id.slice(0, 40), name: x.name.trim().slice(0, 60), custom: sanitizeSpec(x.custom) };
  const q = QUESTION_BY_ID[x.q];
  if (!q) return null;
  return {
    id: x.id.slice(0, 40),
    name: x.name.trim().slice(0, 60),
    q: q.id,
    by: q.bys.includes(x.by) ? x.by : q.defaultBy || q.bys[0],
    kind: q.kinds.includes(x.kind) ? x.kind : q.kinds[0],
  };
}

export function sanitizePrefs(saved = {}) {
  const c = saved.custom;
  const custom = c && isDay(c.start) && isDay(c.end) && c.start <= c.end ? { unit: UNITS.includes(c.unit) ? c.unit : "custom", start: c.start, end: c.end } : null;
  const filters = { ...EMPTY_FILTERS };
  for (const k of Object.keys(EMPTY_FILTERS)) if (typeof saved.filters?.[k] === "string") filters[k] = saved.filters[k].slice(0, 64);
  return {
    preset: PRESET_IDS.includes(saved.preset) || (saved.preset === "custom" && custom) ? saved.preset : DEFAULT_PREFS.preset,
    custom: saved.preset === "custom" ? custom : null,
    filters,
    yearStart: saved.yearStart === 9 ? 9 : 1,
    saved: Array.isArray(saved.saved) ? saved.saved.map(sanitizeSaved).filter(Boolean).slice(0, MAX_SAVED) : [],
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
