// קבוצת התשובה של בקשת זמינות — כל בקשה בקבוצה אחת בלבד, ברשימה, במונים ובפעילות המקבילה.
// הצעת מועד חלופי אינה אישור למועד המקורי: היא קבוצה נפרדת, לא ״זמין״.
// בקשה עם מועד פתוח (נשלחה בלי תאריך ושעה): ״מעוניין/ת״ אינה אישור זמינות — קבוצה נפרדת, בלי שיבוץ.
// סדר הקבוצות ברשימה: מי שאישר, מעוניינים במועד פתוח, ממתינים לתשובה, הציעו מועד, לא זמינים.
export const RESPONSE_ORDER = ["approved", "interested", "pending", "alt", "declined"];

// בקשה עם מועד פתוח = לא נשמר בה מועד בעת השליחה.
export const isOpenDate = (r) => !r?.proposedDate;

export const responseGroupOf = (r) =>
  r.status === "approved" ? (isOpenDate(r) ? "interested" : "approved")
    : r.status === "pending" ? "pending" : r.altDate ? "alt" : "declined";