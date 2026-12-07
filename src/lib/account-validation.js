// אימות שדות ארגון — אותם כללי אימייל, טלפון ואתר כמו בשכבת השמירה.
// מחזיר "" כשתקין, אחרת הודעת שגיאה קצרה בעברית.
import { emailError, urlError } from "@/lib/schema/fields";
import { PHONE_COUNTRIES, phoneError, parsePhone } from "@/lib/phone-countries";

export const COUNTRY_CODES = PHONE_COUNTRIES.map((c) => ({
  code: `+${c.code}`,
  label: `${c.name} ‏+${c.code}`,
}));

export function validateEmail(value) {
  return emailError(value) || "";
}

// טלפון — אורך לפי מדינה, בלי 0 מוביל. קידומת חייבת להיות מהרשימה.
export function validatePhone(prefix, local) {
  const digits = String(local || "").replace(/\D/g, "");
  if (!digits) return "";
  if (!/^\+\d{1,4}$/.test(String(prefix || "").trim())) return "קידומת לא תקינה (למשל +972)";
  return phoneError(joinPhone(prefix, local)) || "";
}

export function validateWebsite(value) {
  return urlError(value) || "";
}

export function normalizeWebsite(value) {
  const v = String(value || "").trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : "https://" + v;
}

// מפצל טלפון שמור לקידומת + מספר מקומי בלי 0 מוביל. ברירת מחדל: ישראל.
export function splitPhone(fullPhone) {
  const s = String(fullPhone || "").trim();
  if (!s) return { prefix: "+972", local: "" };
  const compact = s.replace(/[\s-]/g, "");
  const digits = compact.replace(/\D/g, "");
  const international = compact.startsWith("+") ? compact : digits.startsWith("972") ? `+${digits}` : compact;
  const parsed = parsePhone(international);
  if (parsed.country) return { prefix: `+${parsed.country.code}`, local: parsed.national };
  const m = compact.match(/^(\+\d{1,4})(.*)$/);
  if (m) return { prefix: m[1], local: m[2].replace(/\D/g, "").replace(/^0+/, "") };
  return { prefix: "+972", local: digits.replace(/^0+/, "") };
}

// מדביק קידומת ומספר מקומי, ומוחק 0 מוביל כדי שלא יישמר +9720…
export function joinPhone(prefix, local) {
  const digits = String(local || "").replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return "";
  const code = String(prefix || "").replace(/\D/g, "");
  if (!code) return "";
  return `+${code}${digits}`;
}
