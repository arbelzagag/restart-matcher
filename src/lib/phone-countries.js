// קידומות מדינה לשדה הטלפון בטופס הציבורי. min/max = ספרות המספר המקומי (בלי 0 מוביל).
export const PHONE_COUNTRIES = [
  { iso: "IL", name: "ישראל", flag: "🇮🇱", code: "972", min: 8, max: 9, example: "50-123-4567" },
  { iso: "US", name: "ארה״ב / קנדה", flag: "🇺🇸", code: "1", min: 10, max: 10, example: "201-555-0123" },
  { iso: "GB", name: "בריטניה", flag: "🇬🇧", code: "44", min: 10, max: 10, example: "7400-123456" },
  { iso: "FR", name: "צרפת", flag: "🇫🇷", code: "33", min: 9, max: 9, example: "6-12-34-56-78" },
  { iso: "DE", name: "גרמניה", flag: "🇩🇪", code: "49", min: 10, max: 11, example: "151-23456789" },
  { iso: "IT", name: "איטליה", flag: "🇮🇹", code: "39", min: 9, max: 10, example: "312-345-6789" },
  { iso: "ES", name: "ספרד", flag: "🇪🇸", code: "34", min: 9, max: 9, example: "612-345-678" },
  { iso: "RU", name: "רוסיה", flag: "🇷🇺", code: "7", min: 10, max: 10, example: "912-345-6789" },
  { iso: "UA", name: "אוקראינה", flag: "🇺🇦", code: "380", min: 9, max: 9, example: "50-123-4567" },
  { iso: "AR", name: "ארגנטינה", flag: "🇦🇷", code: "54", min: 10, max: 11, example: "9-11-2345-6789" },
  { iso: "AU", name: "אוסטרליה", flag: "🇦🇺", code: "61", min: 9, max: 9, example: "412-345-678" },
];

export const DEFAULT_COUNTRY = PHONE_COUNTRIES[0];

// "+972501234567" → { country, national }
export function parsePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!String(value || "").trim().startsWith("+")) return { country: DEFAULT_COUNTRY, national: digits.replace(/^0+/, "") };
  const country = [...PHONE_COUNTRIES].sort((a, b) => b.code.length - a.code.length).find((c) => digits.startsWith(c.code));
  return country ? { country, national: digits.slice(country.code.length) } : { country: null, national: digits };
}

export const buildPhone = (country, national) => {
  const n = String(national || "").replace(/\D/g, "").replace(/^0+/, "");
  return n ? `+${country.code}${n}` : "";
};

// הודעת שגיאה בעברית, או null אם המספר תקין.
export function phoneError(value) {
  const { country, national } = parsePhone(value);
  if (!country) return "יש לבחור קידומת מדינה מהרשימה";
  if (national.length < country.min || national.length > country.max) {
    return `מספר לא תקין ל${country.name}, לדוגמה: ${country.example}`;
  }
  if (country.iso === "IL" && !/^[2-9]/.test(national)) return "מספר ישראלי לא תקין, לדוגמה: 50-123-4567";
  return null;
}