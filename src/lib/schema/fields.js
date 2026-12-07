// בדיקות שדה בודד (סוג, enum, סכום, טלפון, אימייל, אתר, ספרות, תאריך) — בלי גישה למסד.
import { ENUMS, ISO_639_1 } from "@/lib/schema/enums";

export const isEmpty = (v) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "") || (Array.isArray(v) && v.length === 0);

// נרמול טלפון: מסירים רווחים ומקפים; 0… → +972…; 972… → +972…; 0 מיותר אחרי 972 נמחק.
export function normalizePhone(value) {
  let p = String(value).replace(/[\s-]/g, "");
  if (p.startsWith("0")) p = "+972" + p.slice(1);
  else if (p.startsWith("972")) p = "+" + p;
  if (p.startsWith("+9720")) p = "+972" + p.slice(5);
  return p;
}

// local@domain.tld — סיומת של שני תווים לפחות. ריק אינו שגיאה.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}(?:\.[^\s@]{2,})?$/i;
export function emailError(value) {
  const v = String(value ?? "").trim();
  if (!v) return null;
  return EMAIL_RE.test(v) ? null : "כתובת אימייל לא תקינה, לדוגמה: name@company.co.il";
}

// אתר עם נקודה בדומיין, עם או בלי http(s). ריק אינו שגיאה.
export function urlError(value) {
  const v = String(value ?? "").trim();
  if (!v) return null;
  const withProto = /^https?:\/\//i.test(v) ? v : "https://" + v;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes(".")) return "כתובת אתר לא תקינה";
    return null;
  } catch {
    return "כתובת אתר לא תקינה";
  }
}

// אורכי ספרות לשדות בנק. ריק אינו שגיאה — החובה נקבעת בנפרד.
export const DIGIT_LIMITS = {
  bank_account_number: { min: 2, max: 10 },
  bank_branch: { min: 2, max: 5 },
  business_id: { min: 9, max: 9 },
};

export function digitsError(value, min, max) {
  const v = String(value ?? "").trim();
  if (!v) return null;
  if (!/^\d+$/.test(v)) return "יש להזין ספרות בלבד";
  if (v.length < min || v.length > max) return min === max ? `יש להזין ${min} ספרות` : `יש להזין ${min}–${max} ספרות`;
  return null;
}

export function bankFieldErrors(values = {}) {
  const errors = {};
  for (const [key, { min, max }] of Object.entries(DIGIT_LIMITS)) {
    const msg = digitsError(values[key], min, max);
    if (msg) errors[key] = msg;
  }
  return errors;
}

export const isE164 = (v) => /^\+[1-9]\d{6,14}$/.test(v);

const hasTwoDecimals = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

let currencies = null;
export function isCurrency(code) {
  if (!/^[A-Z]{3}$/.test(code)) return false;
  try {
    currencies ??= new Set(Intl.supportedValuesOf("currency"));
    return currencies.has(code);
  } catch {
    return true;
  }
}

function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function dateError(value) {
  const v = String(value ?? "").trim();
  if (!v) return null;
  return validDate(v) ? null : "תאריך לא תקין (YYYY-MM-DD)";
}

export function timeError(value) {
  const v = String(value ?? "").trim();
  if (!v) return null;
  return TIME_RE.test(v) ? null : "שעה לא תקינה (HH:MM)";
}

// מחזיר הודעת שגיאה בעברית או null.
export function checkValue(spec, v) {
  if (isEmpty(v)) return spec.required ? "שדה חובה" : null;
  switch (spec.t) {
    case "string":
      if (typeof v !== "string") return "יש להזין טקסט";
      if (spec.enumOf && !ENUMS[spec.enumOf].includes(v)) return "ערך לא חוקי — יש לבחור מהרשימה";
      if (spec.phone && !isE164(v)) return "מספר טלפון לא תקין, יש להזין מספר ישראלי (050-1234567) או בינלאומי (+972501234567)";
      if (spec.email) return emailError(v);
      if (spec.url) return urlError(v);
      if (spec.digits) return digitsError(v, spec.digits.min, spec.digits.max);
      return null;
    case "strings": {
      if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) return "רשימת ערכים לא תקינה";
      const bad = v.filter((x) =>
        spec.lang ? !ISO_639_1.has(x) : spec.arrOf ? !ENUMS[spec.arrOf].includes(x) : false
      );
      if (bad.length) return `${spec.lang ? "קוד שפה לא מוכר" : "ערך לא חוקי"}: ${bad.join(", ")}`;
      if (new Set(v).size !== v.length) return "ערך כפול ברשימה";
      return null;
    }
    case "int":
    case "number": {
      if (typeof v !== "number" || !Number.isFinite(v)) return "יש להזין מספר";
      if (spec.t === "int" && !Number.isInteger(v)) return "יש להזין מספר שלם, בלי שברים";
      if (spec.money && !hasTwoDecimals(v)) return "עד 2 ספרות אחרי הנקודה";
      if (spec.min !== undefined && v < spec.min)
        return spec.min === 0 ? "הערך לא יכול להיות שלילי" : `הערך חייב להיות לפחות ${spec.min}`;
      if (spec.max !== undefined && v > spec.max) return `הערך חייב להיות לכל היותר ${spec.max}`;
      return null;
    }
    case "bool":
      return typeof v === "boolean" ? null : "ערך לא תקין";
    case "date":
      return typeof v === "string" && !dateError(v) ? null : "תאריך לא תקין (YYYY-MM-DD)";
    case "time":
      return typeof v === "string" && !timeError(v) ? null : "שעה לא תקינה (HH:MM)";
    case "datetime":
      return typeof v === "string" && !isNaN(Date.parse(v)) ? null : "תאריך ושעה לא תקינים";
    default:
      return null;
  }
}