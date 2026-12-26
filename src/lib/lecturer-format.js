// הערת בדיקה — לוודא שזה הבראנץ׳ "Responsive lecturers page" לפני מחיקה (תימחק עם השינוי הבא)
// פורמט תאריכים וסכומים למסכי המרצה (עברית, תאריך מקומי — ללא תלות באזור זמן).

const WEEKDAYS = ["יום ראשון", "יום שני", "יום שלישי", "יום רביעי", "יום חמישי", "יום שישי", "שבת"];

const MONTHS = [
  "בינואר",
  "בפברואר",
  "במרץ",
  "באפריל",
  "במאי",
  "ביוני",
  "ביולי",
  "באוגוסט",
  "בספטמבר",
  "באוקטובר",
  "בנובמבר",
  "בדצמבר",
];

// ממיר "2026-12-24" ל-Date מקומי (בלי הזזות אזור זמן).
export function parseDate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function formatDate(value) {
  const d = parseDate(value);
  if (!d) return "—";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getFullYear()}`;
}

export function formatDateLong(value) {
  const d = parseDate(value);
  if (!d) return "—";
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function monthShort(value) {
  const d = parseDate(value);
  if (!d) return "";
  return MONTHS[d.getMonth()].replace(/^ב/, "");
}

export function dayOfMonth(value) {
  const d = parseDate(value);
  return d ? d.getDate() : null;
}

// כמה ימים מהתאריך הזה להיום (0 = היום).
export function daysFromToday(value) {
  const target = parseDate(value);
  if (!target) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

export function relativeLabel(days) {
  if (days === null || days === undefined) return "";
  if (days === 0) return "היום";
  if (days === 1) return "מחר";
  if (days === 2) return "מחרתיים";
  if (days > 0) return `בעוד ${days} ימים`;
  if (days === -1) return "אתמול";
  return `לפני ${Math.abs(days)} ימים`;
}

export function formatMoney(amount) {
  return "₪" + Number(amount || 0).toLocaleString("he-IL");
}