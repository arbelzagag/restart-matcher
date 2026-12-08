// קבוצת התשובה של בקשת זמינות — כל בקשה בקבוצה אחת בלבד, ברשימה, במונים ובפעילות המקבילה.
// הצעת מועד חלופי אינה אישור למועד המקורי: היא קבוצה נפרדת, לא ״זמין״.
export const responseGroupOf = (r) =>
  r.status === "approved" ? "approved" : r.status === "pending" ? "pending" : r.altDate ? "alt" : "declined";