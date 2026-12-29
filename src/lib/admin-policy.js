// מה אדמין רשאי לעשות, לפי מטריצת הגישה. false = חסום: השרת דוחה, והמסך מסתיר את הכפתור.
// כדי לאפשר בעתיד: משנים ל־true ומפרסמים.
// לפעולות שאין להן היום מסך (מחיקה, ייבוא, פרטי תשלום, חשבון מקושר) ייפתח רק השרת — כפתור יש להוסיף בנפרד.
import { PAYMENT_FIELDS } from "@/lib/lecturer-change-fields";

export const ADMIN_PERMISSIONS = {
  editActivity: true, // עריכת עדכון שאדמין כתב בהיסטוריית הטיפול (הערות אוטומטיות לא נערכות)
  writeActivityDirectly: false, // שינוי תיעוד דרך השמירה הכללית (כולל הערות אוטומטיות ושם הכותב)
  changeActivityReminder: true, // קביעה והסרה של תזכורת על תיעוד קיים (התוכן לא משתנה)
  deleteRecords: false, // מחיקת רשומות
  importRecords: false, // ייבוא נתונים מרוכז
  writePaymentDetails: false, // פרטי בנק וחשבונית בכרטיס מרצה
  changeLinkedAccount: false, // החשבון המקושר לכרטיס מרצה
  writeBankRequests: false, // בקשות לעדכון בנק (לא בשימוש)
  writeLecturerNotifications: false, // הודעה למרצה שלא דרך פעולה
  writeAnswersDirectly: false, // תשובת זמינות שלא דרך ״תיעוד תשובה״ (בלי הסימון שאדמין תיעד)
};

export const adminCan = (permission) => ADMIN_PERMISSIONS[permission] === true;

// תשובה באותה צורה של שגיאת שמירה, כדי שהמסכים יציגו אותה כרגיל.
export const adminBlocked = (message) => ({ ok: false, errors: { _form: message } });

export const BLOCKED_MESSAGES = {
  editActivity: "עריכת תיעוד חסומה. אפשר להוסיף תיעוד חדש",
  writeActivityDirectly: "תיעוד עורכים רק מהיסטוריית הטיפול",
  changeActivityReminder: "שינוי תזכורת על תיעוד קיים חסום",
  deleteRecords: "מחיקת רשומות חסומה",
  importRecords: "ייבוא נתונים חסום",
  writePaymentDetails: "פרטי תשלום ניתנים לעריכה רק על ידי המרצה עצמו",
  changeLinkedAccount: "החשבון המקושר נקבע אוטומטית לפי המייל המאומת של המרצה, ואי אפשר לשנות אותו מכאן",
  writeBankRequests: "בקשות לעדכון בנק אינן בשימוש",
  writeLecturerNotifications: "הודעות למרצה נשלחות רק דרך פעולות",
  writeAnswersDirectly: "תשובה בשם מרצה מתעדים רק דרך ״תיעוד תשובה״",
};

const ANSWER_FIELDS = ["answered_by", "answer_channel", "responded_at", "response_note", "alt_datetime"];

// השמירה הכללית (adminSaveRecord): מחזיר את ההרשאה החסרה, או null כשמותר.
// פרטי תשלום וחשבון מקושר נבדקים בשכבת השמירה עצמה (process.server), לפי מה שהשתנה בפועל.
function missingForSave(entity, id, data) {
  if (entity === "CustomerActivity" && id) return "writeActivityDirectly";
  if (entity === "BankUpdateRequest") return "writeBankRequests";
  if (entity === "LecturerNotification") return "writeLecturerNotifications";
  if (entity === "AvailabilityCheck") {
    const status = "availability_request_status" in data && (!!id || data.availability_request_status !== "pending");
    if (status || ANSWER_FIELDS.some((f) => f in data)) return "writeAnswersDirectly";
  }
  return null;
}

export function adminSaveBlock(entity, id, data) {
  const permission = missingForSave(entity, id, data);
  return permission && !adminCan(permission) ? BLOCKED_MESSAGES[permission] : null;
}

// שורת ייבוא: הייבוא מדלג על כללי התהליך, ולכן גם שדות המרצה החסומים נבדקים כאן.
// (ייבוא קובצי הדמו, dataset, לא נבדק שורה־שורה.)
export function adminImportBlock(entity, data) {
  if (entity === "Lecturer") {
    if (!adminCan("writePaymentDetails") && PAYMENT_FIELDS.some((f) => data[f])) return BLOCKED_MESSAGES.writePaymentDetails;
    if (!adminCan("changeLinkedAccount") && data.user_id) return BLOCKED_MESSAGES.changeLinkedAccount;
  }
  return adminSaveBlock(entity, undefined, data);
}
