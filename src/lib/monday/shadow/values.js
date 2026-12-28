// ── כלי פיתוח: דוח צל. קריאת ערכים מ-Monday ונרמול להשוואה. מודול טהור, בלי רשת ובלי מסד. ──
import { emailError, isE164 } from "@/lib/schema/fields";

export const nameKey = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
export const emailKey = (v) => String(v ?? "").trim().toLowerCase();
export const blank = (v) => v === null || v === undefined || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);
// נרמול טקסט מ-Monday: שורות אחידות, רווחים כפולים לאחד, בלי רווח בקצוות. משמש גם את טביעת פרטי הבנק.
export const textKey = (v) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").trim();

export function parseJson(text) {
  if (text === null || text === undefined || text === "") return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// טלפון ← E.164. מספר ישראלי בלי 0 בהתחלה (כמו ש-Monday שומר) מקבל ‎+972. גם קווי (8 ספרות) וגם נייד (9).
// מספר עם + שאינו ישראלי נשמר כמו שהוא אם הוא תקין. אחרת — null.
export function toE164(raw) {
  let d = String(raw ?? "").replace(/[^\d+]/g, "");
  if (!d) return null;
  const plus = d.startsWith("+");
  d = d.replace(/^\+/, "");
  if (d.startsWith("972")) d = d.slice(3);
  else if (plus) return isE164(`+${d}`) ? `+${d}` : null;
  if (d.startsWith("0")) d = d.slice(1);
  return /^\d{8,9}$/.test(d) ? `+972${d}` : null;
}

// כל ערכי העמודות של פריט לפי מזהה העמודה.
export const columnsOf = (item) => Object.fromEntries((item.column_values || []).map((c) => [c.id, c]));

export function readText(cv) {
  const v = textKey(cv?.text);
  return { value: v || null, shown: v || null };
}

// מייל: הכתובת עצמה (value.email), לא טקסט התצוגה. טקסט תצוגה שונה מהכתובת מסומן.
export function readEmail(cv) {
  const parsed = parseJson(cv?.value);
  const address = String(parsed?.email || (parsed ? "" : cv?.text) || "").trim();
  const display = String(parsed?.text || "").trim();
  const problems = [];
  if (address && display && emailKey(display) !== emailKey(address)) problems.push({ code: "email_text_mismatch" });
  if (!address) return { value: null, shown: null, problems };
  if (emailError(address)) return { value: null, shown: address, problems: [...problems, { code: "invalid_email" }] };
  return { value: address, shown: address, problems };
}

export function readPhone(cv) {
  const raw = String(parseJson(cv?.value)?.phone || cv?.text || "").trim();
  if (!raw) return { value: null, shown: null, problems: [] };
  const value = toE164(raw);
  return { value, shown: raw, problems: value ? [] : [{ code: "invalid_phone" }] };
}

export function readNumber(cv) {
  const t = String(cv?.text ?? "").replace(/,/g, "").trim();
  if (!t) return { value: null, shown: null };
  const n = Number(t);
  return Number.isFinite(n) ? { value: n, shown: t } : { value: null, shown: t, problems: [{ code: "invalid_number" }] };
}

// עמודת סטטוס: התווית. ערך ריק עם טקסט = תווית ברירת המחדל של העמודה. תווית מושבתת נקראת כריקה.
export function readStatus(cv, labels) {
  const label = nameKey(cv?.text);
  if (!label) return { value: null, shown: null };
  const defaulted = cv?.value === null || cv?.value === undefined ? true : undefined;
  if (labels && labels.inactive.has(label) && !labels.active.has(label)) {
    return { value: null, shown: label, defaulted, problems: [{ code: "deactivated_label" }] };
  }
  return { value: label, shown: label, defaulted };
}

// עמודת dropdown: מזהי התוויות ושמותיהן.
export function readDropdown(cv, names) {
  const ids = (parseJson(cv?.value)?.ids || []).map(String);
  const labels = ids.map((id) => names?.get(id) || null);
  const fallback = String(cv?.text || "").split(",").map(nameKey).filter(Boolean);
  return { ids, labels: labels.every(Boolean) ? labels : fallback, shown: (labels.every(Boolean) ? labels : fallback).join(", ") || null };
}

// עמודת קישור לבורד אחר: מזהי הפריטים המקושרים ושמותיהם (display_value, מופרדים בפסיקים).
export function readRelation(cv) {
  const ids = Array.isArray(cv?.linked_item_ids) ? cv.linked_item_ids : (parseJson(cv?.value)?.linkedPulseIds || []).map((x) => x.linkedPulseId);
  const shownText = nameKey(cv?.display_value ?? cv?.text);
  // פריט מקושר אחד: כל הטקסט הוא השם שלו, גם אם יש בו פסיק ("תיכון מקיף אלונים, נתניה"). כמה פריטים — מפרידים בפסיקים.
  const names = !shownText ? [] : ids.length === 1 ? [shownText] : shownText.split(",").map(nameKey).filter(Boolean);
  return { ids: ids.map(String), names, shown: shownText || null };
}

// עמודת link: מזהה הרשומה ב-Base44 מתוך הכתובת (…/<route>/<id>).
export function recordIdFromLink(cv, route) {
  const url = String(parseJson(cv?.value)?.url || cv?.text || "");
  return url.match(new RegExp(`/${route}/([A-Za-z0-9_-]+)`))?.[1] || null;
}

export function readLocation(cv) {
  const parsed = parseJson(cv?.value);
  const v = textKey(parsed?.address || cv?.text);
  return { value: v || null, shown: v || null };
}

// ── תאריכים: Monday שומר תאריך ושעה ב-UTC. ההשוואה בשעון ישראל. ──
const IL = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jerusalem",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function israelParts(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const p = Object.fromEntries(IL.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const stamp = (parts) => (parts ? (parts.time ? `${parts.date} ${parts.time}` : parts.date) : null);

// עמודת תאריך ← "YYYY-MM-DD HH:MM" בשעון ישראל, או "YYYY-MM-DD" כשאין שעה.
export function readDate(cv) {
  const parsed = parseJson(cv?.value);
  const date = parsed?.date;
  if (!date) return { value: null, shown: null };
  if (!parsed.time) return { value: date, shown: date };
  const parts = israelParts(`${date}T${parsed.time}Z`);
  const v = stamp(parts);
  return { value: v, shown: v };
}
// מועד ב-Base44 (datetime) ← אותו פורמט. האפליקציה שומרת שעון ישראל בלי אזור זמן ("2026-12-16T23:00:00"),
// ולכן מחרוזת כזו נלקחת כמו שהיא. רק מחרוזת עם Z או היסט מומרת לשעון ישראל.
export function base44Instant(iso) {
  const s = String(iso ?? "").trim();
  if (!s) return null;
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) return stamp(israelParts(s));
  const m = s.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  return m ? (m[2] ? `${m[1]} ${m[2]}` : m[1]) : null;
}
// תאריך + שעה מקומיים ב-Base44 ← אותו פורמט.
export const base44DateTime = (date, time) => (date ? (time ? `${date} ${String(time).slice(0, 5)}` : String(date).slice(0, 10)) : null);

// ── תוויות: מהגדרות העמודה ב-Monday ──
export function labelSets(column) {
  const settings = parseJson(column?.settings_str) || {};
  const off = new Set((settings.deactivated_labels || []).map(String));
  const raw = settings.labels || {};
  const entries = Array.isArray(raw) ? raw.map((l) => [String(l.id), l.name]) : Object.entries(raw);
  const active = new Set();
  const inactive = new Set();
  const names = new Map();
  for (const [id, name] of entries) {
    const label = nameKey(name);
    if (!label) continue;
    names.set(String(id), label);
    (off.has(String(id)) ? inactive : active).add(label);
  }
  return { active, inactive, names };
}

export const sameText = (a, b) => textKey(a) === textKey(b);
export const sameEmail = (a, b) => emailKey(a) === emailKey(b);
export const sameName = (a, b) => nameKey(a) === nameKey(b);
export const sameValue = (a, b) => (blank(a) && blank(b)) || a === b;
// כמו sameSet, אבל סופר כפילויות: ["אבי", "אבי"] שונה מ-["אבי"] (שני פריטים מקושרים עם אותו שם).
export const sameList = (a, b) => {
  const x = [...(a || [])].sort();
  const y = [...(b || [])].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

export const sameSet = (a, b) => {
  const x = new Set(a || []);
  const y = new Set(b || []);
  return x.size === y.size && [...x].every((v) => y.has(v));
};
