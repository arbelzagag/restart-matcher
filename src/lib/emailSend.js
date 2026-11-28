import { toast } from "sonner";

// שליחת הודעות דורשת פונקציית שרת (SendEmail Core integration).
// בסניף זה לא ניתן ליצור פונקציות שרת — יש למזג לענף הראשי כדי לאפשר שליחה בפועל.
// תבניות האימייל כבר נוצרו תחת base44/emails/.
// לאחר מיזוג, ניצור פונקציית שרת שתשתמש ב-SendEmail עם התבניות.
//
// ערוץ אימייל פעיל. ערוץ WhatsApp Business יתווסף בעתיד.

const NOT_AVAILABLE_MSG = "שליחת אימייל דורשת מיזוג הסניף לענף הראשי — פונקציית השרת תיווצר שם";

// שליחת בקשות זמינות למרצים באימייל.
// opportunity — פרטי ההרצאה
// lecturerIds — מערך מזהי מרצים
// message — נוסח ההודעה הערוך (אופציונלי; יוזן כברירת מחדל אם חסר)
// channel — "email" (ברירת מחדל) | "whatsapp" (עתידי)
export async function sendAvailabilityEmails(opportunity, lecturerIds, message, channel = "email") {
  if (channel === "whatsapp") {
    toast.error("חיבור WhatsApp Business טרם הוגדר — יתווסף בעתיד");
    return { success: false, reason: "whatsapp_not_configured" };
  }

  // לאחר מיזוג: קריאה לפונקציית שרת שתשלח אימייל עם תבנית AvailabilityRequest
  // לכל מרצה ב-lecturerIds עם פרטי ההרצאה והנוסח הערוך.
  toast.error(NOT_AVAILABLE_MSG);
  return { success: false, reason: "backend_not_available" };
}

// שליחת אישור הזמנה למרצה וללקוח + עדכון למרצים שלא נבחרו.
export async function sendConfirmationEmails(opportunity, channel = "email") {
  if (channel === "whatsapp") {
    toast.error("חיבור WhatsApp Business טרם הוגדר — יתווסף בעתיד");
    return { success: false, reason: "whatsapp_not_configured" };
  }

  // לאחר מיזוג: שליחת 3 סוגי אימייל:
  // 1. LectureConfirmationLecturer למרצה הנבחר
  // 2. LectureConfirmationClient ללקוח
  // 3. LectureCancelled לשאר המרצים שהוזמנו
  toast.error(NOT_AVAILABLE_MSG);
  return { success: false, reason: "backend_not_available" };
}