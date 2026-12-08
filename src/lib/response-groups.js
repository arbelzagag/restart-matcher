// קבוצת התשובה של בקשת זמינות — כל בקשה בקבוצה אחת בלבד, ברשימה, במונים ובפעילות המקבילה.
// הצעת מועד חלופי אינה אישור למועד המקורי: היא קבוצה נפרדת, לא ״זמין״.
// סדר הקבוצות ברשימה: מי שאישר, ממתינים לתשובה, הציעו מועד חלופי, לא זמינים.
export const RESPONSE_ORDER = ["approved", "pending", "alt", "declined"];

export const responseGroupOf = (r) =>
  r.status === "approved" ? "approved" : r.status === "pending" ? "pending" : r.altDate ? "alt" : "declined";