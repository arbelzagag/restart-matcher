// אימות שדות ארגון — אימייל, טלפון (עם קידומת מדינה) וכתובת אתר.
// מחזיר "" כשתקין, אחרת הודעת שגיאה קצרה בעברית.

export const COUNTRY_CODES = [
  { code: "+972", label: "ישראל ‏+972", min: 9, max: 10 },
  { code: "+1", label: "ארה״ב / קנדה ‏+1", min: 10, max: 10 },
  { code: "+44", label: "בריטניה ‏+44", min: 10, max: 10 },
  { code: "+33", label: "צרפת ‏+33", min: 9, max: 9 },
  { code: "+49", label: "גרמניה ‏+49", min: 10, max: 11 },
  { code: "+39", label: "איטליה ‏+39", min: 9, max: 10 },
  { code: "+34", label: "ספרד ‏+34", min: 9, max: 9 },
  { code: "+61", label: "אוסטרליה ‏+61", min: 9, max: 9 },
  { code: "+972", label: "ישראל ‏+972", min: 9, max: 10 },
];

const COUNTRY_BY_CODE = new Map(COUNTRY_CODES.map((c) => [c.code, c]));

// אימייל — מקבל כל סיומת תקינה (TLD), כולל סיומות ארוכות ומרובות נקודות.
export function validateEmail(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  // local@domain.tld — TLD מ-2 תווים לפחות, מאפשר מספר תת-דומנים וסיומות ארוכות.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}(?:\.[^\s@]{2,})?$/i.test(v)) return "כתובת אימייל לא תקינה";
  return "";
}

// טלפון — בודק אורך ספרות תקני לפי קידומת המדינה שנבחרה.
export function validatePhone(prefix, local) {
  const digits = String(local || "").replace(/\D/g, "");
  if (!digits && !prefix) return "";
  const country = COUNTRY_BY_CODE.get(prefix);
  if (country) {
    if (digits.length < country.min) return `חסרות ספרות — נדרש ${country.min}–${country.max}`;
    if (digits.length > country.max) return `הרבה ספרות — נדרש ${country.min}–${country.max}`;
    return "";
  }
  // קידומת חופשית — פורמט +dd עד +dddd ומספר מקומי סביר
  if (!/^\+\d{1,4}$/.test(prefix)) return "קידומת לא תקינה (למשל +972)";
  if (digits.length < 3) return "מספר מקומי קצר מדי";
  return "";
}

// אתר אינטרנט — מקבל עם או בלי http(s)://, מנרמל לקישור מלא.
export function validateWebsite(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  const withProto = /^https?:\/\//i.test(v) ? v : "https://" + v;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes(".")) return "כתובת אתר לא תקינה";
    return "";
  } catch {
    return "כתובת אתר לא תקינה";
  }
}

export function normalizeWebsite(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : "https://" + v;
}

// מפצל טלפון שמור לקידומת + מספר מקומי. ברירת מחדל: ישראל.
export function splitPhone(fullPhone) {
  const s = String(fullPhone || "").trim();
  if (!s) return { prefix: "+972", local: "" };
  const sorted = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const c of sorted) {
    if (s.startsWith(c.code)) return { prefix: c.code, local: s.slice(c.code.length).trim() };
  }
  // קידומת חופשית — מתחילה ב-+ ואז ספרות
  const m = s.match(/^(\+\d{1,4})(.*)$/);
  if (m) return { prefix: m[1], local: m[2].trim() };
  return { prefix: "+972", local: s };
}

export function joinPhone(prefix, local) {
  const digits = String(local || "").replace(/\D/g, "");
  if (!digits) return "";
  return `${prefix}${digits}`;
}