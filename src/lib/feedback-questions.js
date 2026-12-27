// שאלות טופס המשוב — אותן שאלות ובאותו סדר כמו בטופס «משוב לאחר הרצאה» במאנדי (ארבל, 27.12).
// שם המוסד, המרצה ותאריך ההרצאה ידועים מהפנייה ומוצגים ללקוח בראש הטופס, בלי שיצטרך למלא אותם.
// חובה — כמו במאנדי: שם המוסד, שם המרצה, תאריך, מספר הנוכחים, הדירוג, «מה לקחת» ו«במה ניתן לשפר».
export const FEEDBACK_TEXT_QUESTIONS = [
  { key: "recommend_text", label: "מה הייתם אומרים למי ששוקל להזמין הרצאה?", rows: 3 },
  { key: "takeaway_text", label: "מה לקחת מההרצאה?", hint: "מהו המסר המרכזי שאתם לוקחים איתכם מההרצאה?", rows: 3, required: true },
  { key: "hear_more_text", label: "על איזה חלק מההרצאה היית רוצה לשמוע עוד?", rows: 1 },
  { key: "keep_text", label: "מה הייתם ממליצים לנו לשמר?", rows: 3 },
  { key: "improve_text", label: "במה לדעתכם ניתן לשפר בהרצאה?", rows: 3, required: true },
];
export const FEEDBACK_REQUIRED_TEXT = FEEDBACK_TEXT_QUESTIONS.filter((q) => q.required).map((q) => q.key);
export const MEDIA_MAX_FILES = 10;
export const MEDIA_MAX_BYTES = 50 * 1024 * 1024;
export const isMediaType = (t) => /^(image|video)\//.test(String(t || ""));

// בדיקת הטופס לפני שליחה — אותה בדיקה בדפדפן ובשרת. מחזירה שגיאה לכל שדה.
export function feedbackErrorsOf(d) {
  const e = {};
  const blank = (v) => !String(v ?? "").trim();
  if (blank(d.orgName)) e.orgName = "יש למלא את שם החברה / המוסד";
  if (blank(d.lecturerName)) e.lecturerName = "יש למלא את שם המרצה";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.lectureDate || ""))) e.lectureDate = "יש לבחור את תאריך ההרצאה";
  const n = d.attendees;
  if (n === "" || n == null || !Number.isInteger(Number(n)) || Number(n) < 0) e.attendees = "יש למלא כמה אנשים נכחו בהרצאה";
  if (!(d.rating >= 1 && d.rating <= 5)) e.rating = "יש לבחור דירוג";
  for (const k of FEEDBACK_REQUIRED_TEXT) if (blank(d.answers?.[k])) e[k] = "שדה חובה";
  return e;
}
export const FEEDBACK_TEXT_KEYS = FEEDBACK_TEXT_QUESTIONS.map((q) => q.key);
export const FEEDBACK_TEXT_MAX = 2000;
export const RATING_LABELS = ["", "לא טוב", "בסדר", "טוב", "טוב מאוד", "מצוין"];

// משפט קצר מתוך התשובות — לתצוגה ביומן הפעילות.
export const feedbackGist = (f) => FEEDBACK_TEXT_KEYS.map((k) => f?.[k]).find((v) => v && String(v).trim()) || f?.comment || "";
