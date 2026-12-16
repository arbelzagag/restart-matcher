// הודעות שגיאה ברורות לבקשות זמינות: ממפות את שגיאות השרת (לפי שדה ותוכן) לטקסט ידידותי עם פעולה מומלצת.
import { fieldErrorsOf } from "@/lib/schema/client";

export const INVITATION_ERRORS = {
  notApproved: "לא ניתן לשלוח בקשת זמינות לפני שההזדמנות אושרה, עדכנו את סטטוס המכירה ל״אושרה״ ונסו שוב",
  opportunityMissing: "ההזדמנות לא נמצאה במערכת, רעננו את הדף ונסו שוב",
  lecturerNotReady: "אפשר לזמן רק מרצה בסטטוס ״פעיל״, עדכנו את הסטטוס בפרופיל שלו",
  lecturerMissing: "המרצה לא נמצא במערכת, ייתכן שהוסר, רעננו את הדף ובחרו מרצה אחר",
  cannotMove: "לא ניתן להעביר בקשה קיימת למרצה או להזדמנות אחרת, צרו בקשה חדשה",
  noAppUser: "למרצה אין חשבון משתמש באפליקציה, שלחו את הבקשה במייל או בוואטסאפ",
  noChannel: "לא נבחר ערוץ שליחה, בחרו מייל, וואטסאפ או אפליקציה",
  duplicate: "כבר קיימת בקשת זמינות למרצה הזה בהזדמנות הזו",
  invalidFee: "סכום ההצעה למרצה לא תקין, הזינו מספר חיובי, עם עד 2 ספרות אחרי הנקודה",
  cancelled: "הבקשה בוטלה, ולכן אי אפשר לעדכן את התשובה עליה",
  locked: "השיבוץ להזדמנות הזו כבר נסגר, ולכן אי אפשר לשנות תשובות",
  notSent: "אפשר לסמן תשובה רק אחרי שהבקשה נשלחה למרצה",
  forbidden: "אין לך הרשאה לעדכן את הבקשה הזו",
  notFound: "בקשת הזמינות לא נמצאה, ייתכן שנמחקה, רעננו את הדף",
  fallback: "שמירת בקשת הזמינות נכשלה, נסו שוב בעוד רגע",
};

// [שדה, מילת מפתח בהודעת השרת, הודעה]. הסדר קובע: הראשון שמתאים מנצח.
// "server" = להציג את הודעת השרת כפי שהיא (מדיניות השליחה האחידה).
const RULES = [
  ["opportunity_id", "השיחה", "server"],
  ["opportunity_id", "בירור וסגירת פרטים", "server"],
  ["opportunity_id", "להשלים", "server"],
  ["opportunity_id", "שיבוץ", "server"],
  ["opportunity_id", "לא יצאה", "server"],
  ["opportunity_id", "שאושרה", "notApproved"],
  ["opportunity_id", "לא קיימת", "opportunityMissing"],
  ["opportunity_id", "חובה", "opportunityMissing"],
  ["lecturer_id", "להעביר", "cannotMove"],
  ["lecturer_id", "לא קיימת", "lecturerMissing"],
  ["lecturer_id", "חובה", "lecturerMissing"],
  ["lecturer_id", "בשלב", "lecturerNotReady"],
  ["delivery_channel", "משתמש", "noAppUser"],
  ["delivery_channel", "", "noChannel"],
  ["availability_request_status", "בוטלה", "cancelled"],
  ["availability_request_status", "נסגר", "locked"],
  ["availability_request_status", "נשלחה", "notSent"],
  ["availability_request_status", "רק המרצה", "forbidden"],
  ["offered_fee", "", "invalidFee"],
  ["_form", "לא נמצאה", "notFound"],
];

export function invitationErrorText(error) {
  const fe = fieldErrorsOf(error);
  if (!fe) return /forbidden/i.test(error?.message || "") ? INVITATION_ERRORS.forbidden : INVITATION_ERRORS.fallback;
  if (Object.values(fe).some((m) => String(m).includes("הצירוף הזה כבר קיים"))) return INVITATION_ERRORS.duplicate;
  const hit = RULES.find(([field, word]) => fe[field] && String(fe[field]).includes(word));
  if (!hit) return INVITATION_ERRORS.fallback;
  return hit[2] === "server" ? String(fe[hit[0]]) : INVITATION_ERRORS[hit[2]];
}