// כללי בחירת מועד להרצאה — משותפים לדפדפן ולשרת.
// 1. אי אפשר לקבוע הרצאה (או לשנות מועד) לתאריך שכבר עבר. היום עצמו מותר.
// 2. שעת הרצאה רק בין 08:00 בבוקר ל-23:00 בלילה (כולל). שאר השעות חסומות.
// התאריך של ״היום״ נקבע לפי שעון ישראל, כדי שהדפדפן והשרת יסכימו.

export const LECTURE_MIN_TIME = "08:00";
export const LECTURE_MAX_TIME = "23:00";
export const LECTURE_HOURS = Array.from({ length: 16 }, (_, i) => String(i + 8).padStart(2, "0"));

export const PAST_DATE_MSG = "אי אפשר לבחור תאריך שכבר עבר";
export const HOURS_MSG = `אפשר לבחור שעה בין ${LECTURE_MIN_TIME} ל-${LECTURE_MAX_TIME}`;

// התאריך של היום בישראל, YYYY-MM-DD.
export function todayIL(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function pastDateError(date, now = new Date()) {
  const v = String(date ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  return v < todayIL(now) ? PAST_DATE_MSG : null;
}

export function lectureTimeError(time) {
  const v = String(time ?? "").trim();
  if (!/^\d{2}:\d{2}$/.test(v)) return null;
  return v < LECTURE_MIN_TIME || v > LECTURE_MAX_TIME ? HOURS_MSG : null;
}

// שגיאות מועד של הרצאה: { date?, time? }.
// prev — המועד השמור. בודקים רק מה שהשתנה, כדי שהרצאה שכבר התקיימה (או שעה ישנה) תישמר כרגיל.
export function scheduleErrorsOf({ date, time } = {}, prev = null, now = new Date()) {
  const changed = (a, b) => !prev || String(a ?? "").trim() !== String(b ?? "").trim();
  const errors = {};
  const d = changed(date, prev?.date) && pastDateError(date, now);
  if (d) errors.date = d;
  const t = changed(time, prev?.time) && lectureTimeError(time);
  if (t) errors.time = t;
  return errors;
}

// שגיאה אחת למועד מלא (הצעת מועד חלופי / מועד נגדי).
export function slotError(date, time, now = new Date()) {
  const e = scheduleErrorsOf({ date, time }, null, now);
  return e.date || e.time || null;
}
