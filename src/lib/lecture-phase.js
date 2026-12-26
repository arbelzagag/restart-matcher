// מקור אחד לשאלה ״האם הרצאה של מרצה עדיין לפניו, או שכבר עברה״ — משותף ל״הרצאות קרובות״ / ״ההרצאות שלי״
// (views.server.js) וללוח השנה של המרצה (calendar.server.js), כדי ששניהם יתנהגו תמיד אותו דבר.
//
// הכלל היום (הוחלט 26.12): לפי הסטטוס בלבד, לא לפי התאריך.
//   משובצת (assigned) — ״קרובה״ / ״נקבעה״, גם אם המועד כבר עבר ועוד לא סומנה התקיימה / לא התקיימה.
//   התקיימה (completed) — ״עברה״ (בלוח: אפור, ״הרצאה שעברה״).
//   בוטלה / לא התקיימה — לא מוצגת באף אחד מהם.
// שינוי עתידי בכלל (למשל טיפול בהרצאה שמועדה עבר ולא עודכנה) — כאן בלבד.
export const UPCOMING_STATUSES = ["assigned"];
export const PAST_STATUSES = ["completed"];
export const LECTURE_STATUSES = [...UPCOMING_STATUSES, ...PAST_STATUSES];

// "upcoming" | "past" | null (לא מוצגת).
export function lecturePhase(operationalStatus) {
  if (UPCOMING_STATUSES.includes(operationalStatus)) return "upcoming";
  if (PAST_STATUSES.includes(operationalStatus)) return "past";
  return null;
}
