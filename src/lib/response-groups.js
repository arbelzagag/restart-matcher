// קבוצת התשובה של בקשת זמינות — כל בקשה בקבוצה אחת בלבד, ברשימה, במונים ובפעילות המקבילה.
// הצעת מועד חלופי אינה אישור למועד המקורי: היא קבוצה נפרדת, לא ״זמין״.
// סדר הטיפול ברשימה: מי שאישר, הצעה שממתינה להחלטת המנהל, ממתינים לתשובה, לא זמינים.
export const RESPONSE_ORDER = ["approved", "alt", "pending", "declined"];

export const responseGroupOf = (r) =>
  r.status === "approved" ? "approved" : r.status === "pending" ? "pending" : r.altDate ? "alt" : "declined";