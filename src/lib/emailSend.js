import { toast } from "sonner";

// שליחת אימייל דורשת פונקציית שרת (SendEmail Core integration).
// בסניף זה לא ניתן ליצור פונקציות שרת — יש למזג לענף הראשי כדי לאפשר שליחה בפועל.
// תבניות האימייל כבר נוצרו תחת base44/emails/.
// לאחר מיזוג, ניצור פונקציית שרת שתשתמש ב-SendEmail עם התבניות.

const NOT_AVAILABLE_MSG = "שליחת אימייל דורשת מיזוג הסניף לענף הראשי — פונקציית השרת תיווצר שם";

export async function sendAvailabilityEmails(opportunity, lecturerIds) {
  // לאחר מיזוג: קריאה לפונקציית שרת שתשלח אימייל עם תבנית AvailabilityRequest
  // לכל מרצה ב-lecturerIds עם פרטי ההרצאה וקישור לאישור/דחייה.
  toast.error(NOT_AVAILABLE_MSG);
  return { success: false, reason: "backend_not_available" };
}

export async function sendConfirmationEmails(opportunity) {
  // לאחר מיזוג: שליחת 3 סוגי אימייל:
  // 1. LectureConfirmationLecturer למרצה הנבחר
  // 2. LectureConfirmationClient ללקוח
  // 3. LectureCancelled לשאר המרצים שהוזמנו
  toast.error(NOT_AVAILABLE_MSG);
  return { success: false, reason: "backend_not_available" };
}