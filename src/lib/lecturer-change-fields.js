// השדות שהמרצה יכול לשנות בעצמו בפרופיל, ושעל שינוי בהם הצוות מקבל התראה (בלי אישור).
// משותף לשרת (src/lib/lecturer-change.server.js — רישום השינוי) ולמסך (LecturerChangesNotice — הצגת השינוי לצוות).
//
// שדות שהמרצה *לא* משנה בעצמו (ולכן אינם כאן): אימייל (מזהה את חשבון ההתחברות), סטטוס (החלטת הצוות על שיבוץ),
// הערות פנימיות (של הצוות בלבד, המרצה לא רואה אותן).

// פרטי פרופיל — נשמר גם הערך הקודם, כדי להציג לצוות "מה היה ← מה עכשיו".
export const PROFILE_FIELDS = ["full_name", "phone", "profile_media_url", "bio", "lecture_modes", "regions", "languages"];

// הערכים (תגיות) — לא שדה ברשומת המרצה אלא קישורים בטבלת LecturerTopic. נרשמים תחת המפתח "values" (מזהי Value).
export const VALUES_FIELD = "values";

// פרטי תשלום — נשמרים רק שמות השדות שהשתנו, בלי הערכים (צמצום מידע רגיש). הערכים העדכניים מוצגים בכרטיס התשלום.
export const PAYMENT_FIELDS = [
  "account_holder", "bank_name", "bank_branch", "bank_branch_name",
  "bank_account_number", "invoice_type", "invoice_name", "business_id",
];

// הסדר שבו השינויים מוצגים לצוות.
export const TRACKED_FIELDS = [...PROFILE_FIELDS.slice(0, 4), VALUES_FIELD, ...PROFILE_FIELDS.slice(4), ...PAYMENT_FIELDS];

// שדה שאדמין הוסיף ופתח למרצה (CustomField) — נרשם לפי המזהה שלו, ומוצג אחרי השדות הקבועים.
const CUSTOM = "custom:";
export const customKey = (fieldId) => `${CUSTOM}${fieldId}`;
export const customFieldId = (field) => (field.startsWith(CUSTOM) ? field.slice(CUSTOM.length) : null);
export const orderFields = (fields) => [...TRACKED_FIELDS.filter((f) => fields.has(f)), ...[...fields].filter(customFieldId)];

export const CHANGE_FIELD_LABELS = {
  full_name: "שם",
  phone: "טלפון",
  profile_media_url: "תמונת פרופיל",
  bio: "ביו",
  values: "ערכים",
  lecture_modes: "אופני הרצאה",
  regions: "אזורים",
  languages: "שפות",
  account_holder: "בעל החשבון",
  bank_name: "בנק",
  bank_branch: "סניף",
  bank_branch_name: "שם הסניף",
  bank_account_number: "מספר חשבון",
  invoice_type: "סוג חשבונית",
  invoice_name: "שם לחשבונית",
  business_id: "מספר עוסק/חברה",
};
