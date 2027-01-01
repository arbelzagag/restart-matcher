// מקור יחיד לתוויות העבריות של כל הרשימות הסגורות (מתוך enum_labels.csv).
// במסד נשמר תמיד המפתח באנגלית (value); בממשק מוצגת רק התווית (label_he).
// לשינוי טקסט: עורכים את השורה כאן ורק כאן. סדר השורות = סדר התפריטים והשלבים.
// סטטוס "draft" = טקסט זמני שיתעדכן בהמשך כאן.
//
// שורה: [enum, value, label_he, label_status, business_note]
const ROWS = [
  ["customer_type", "organization", "ארגון", "final", ""],
  ["customer_type", "individual", "אדם פרטי", "final", ""],
  ["registration_number_type", "company_id", "מזהה עסקי (ח.פ)", "final", ""],
  ["registration_number_type", "national_id", "ת״ז", "final", ""],
  ["account_status", "initial", "בהקמה", "final", ""],
  ["account_status", "active", "פעיל", "final", ""],
  ["account_status", "inactive", "לא פעיל", "final", ""],
  ["contact_status", "active", "פעיל", "final", ""],
  ["contact_status", "inactive", "לא פעיל", "final", ""],
  ["contact_account_status", "current", "פעיל", "final", ""],
  ["contact_account_status", "historical", "היסטורי", "final", ""],
  ["job_title", "office_manager", "מנהל.ת משרד", "final", ""],
  ["job_title", "student_union", "אגודת הסטודנטים", "final", ""],
  ["job_title", "employee_experience", "חווית עובד", "final", ""],
  ["job_title", "project_manager", "מנהלת פרוייקט", "final", ""],
  ["job_title", "social_coordinator", "רכזת חברתית", "final", ""],
  ["job_title", "community_relations", "קשרי קהילה", "final", ""],
  ["job_title", "operations_manager", "מנהלת אופרציה", "final", ""],
  ["job_title", "social_responsibility", "אחריות חברתית", "final", ""],
  ["job_title", "volunteer_manager", "מנהלת פעילות התנדבותית", "final", ""],
  ["job_title", "executive_assistant", "עוזרת מנהלת", "final", ""],
  ["job_title", "hr_manager", "מנהלת משאבי אנוש", "final", ""],
  ["contact_channel", "email", "אימייל", "final", ""],
  ["contact_channel", "phone", "טלפון", "final", ""],
  ["contact_channel", "whatsapp", "וואטספ", "final", ""],
  ["inquiry_source", "website", "אתר", "final", ""],
  ["inquiry_source", "phone", "טלפון", "final", ""],
  ["inquiry_source", "email", "אימייל", "final", ""],
  ["inquiry_source", "whatsapp", "וואטספ", "final", ""],
  ["sales_status", "new", "הזמנה חדשה", "final", "הזמנה חדשה במערכת"],
  ["sales_status", "in_review", "הזמנה בבדיקה", "final", "הזמנה בבדיקה"],
  ["sales_status", "proposal", "נשלחה הצעה ללקוח", "final", "נשלחה הצעה לאישור לקוח"],
  ["sales_status", "closing", "תיאומים מול לקוח", "final", "סגירת תיאומים מול לקוח"],
  ["sales_status", "approved", "נסגר בהצלחה", "final", "נסגר בהצלחה"],
  ["sales_status", "did_not_happen", "לא יצא לפועל", "final", "הזמנה נכשלה"],
  ["sales_status", "future_opportunity", "הזדמנות עתידית", "final", "נשמרה כהצעה להזמנה עתידית"],
  ["account_category", "business", "חברה", "final", ""],
  ["account_category", "hitech", "חברת הייטק", "final", ""],
  ["account_category", "government", "ממשלתי", "final", ""],
  ["account_category", "office", "משרד", "final", ""],
  ["account_category", "municipality", "עירייה", "final", ""],
  ["account_category", "local_council", "מועצה איזורית", "final", ""],
  ["account_category", "military", "צה״ל", "final", ""],
  ["account_category", "nonprofit", "עמותה", "final", ""],
  ["account_category", "organization", "ארגון", "final", ""],
  ["account_category", "philanthropic_fund", "קרן פילנטרופית", "final", ""],
  ["account_category", "health_organization", "ארגון בריאות", "final", ""],
  ["account_category", "education", "חינוך", "final", ""],
  ["account_category", "school", "בית ספר", "final", ""],
  ["account_category", "college", "מכללה", "final", ""],
  ["account_category", "pre_military", "מכינה צבאית", "final", ""],
  ["account_category", "scouts", "צופים", "final", ""],
  ["account_category", "assisted_living", "דיור מוגן", "final", ""],
  ["account_category", "community_center", "מתנ״סים", "final", ""],
  ["account_category", "private", "פרטי", "final", ""],
  ["industry", "education", "חינוך", "final", ""],
  ["industry", "hitech", "חברת הייטק", "final", ""],
  ["industry", "nonprofit_third_sector", "עמותה", "final", ""],
  ["industry", "government_authority", "ממשלתי", "final", ""],
  ["industry", "other", "אחר", "final", ""],
  ["industry", "arts", "אומנות", "final", ""],
  ["industry", "insurance", "ביטוח", "final", ""],
  ["industry", "entertainment_media", "בידור / תקשורת / מדיה", "final", ""],
  ["lead_source", "social_media", "רשתות חברתיות", "final", ""],
  ["lead_source", "via_team_member", "דרך חבר.ת צוות", "final", ""],
  ["lead_source", "proactive_outreach", "פניה יזומה", "final", ""],
  ["lead_source", "recommendation", "המלצה", "final", ""],
  ["lead_source", "community", "קהילה", "final", ""],
  ["lead_source", "community_event", "אירוע קהילתי", "final", ""],
  ["lead_source", "volunteer_community", "מתנדב קהילתי", "final", ""],
  ["lead_source", "partners", "שותפים", "final", ""],
  ["lead_source", "whatsapp_groups", "קבוצות וואטספ", "final", ""],
  ["lead_source", "mentoring", "מנטורינג", "final", ""],
  ["lead_source", "met_restart_rep", "נציג ריסטרט", "final", ""],
  ["lead_source", "restart_website", "אתר ריסטרט", "final", ""],
  ["lead_source", "speaker_team", "מרצה בנבחרת", "final", ""],
  ["lead_source", "project", "פרוייקט", "final", ""],
  ["lead_source", "returning_customer", "לקוח חוזר", "final", ""],
  ["attendees_range", "0-49", "0-49", "final", ""],
  ["attendees_range", "50-99", "50-99", "final", ""],
  ["attendees_range", "100-149", "100-149", "final", ""],
  ["attendees_range", "150-199", "150-199", "final", ""],
  ["attendees_range", "200+", "200+", "final", ""],
  ["payment_status", "pending", "ממתין לתשלום", "final", ""],
  ["payment_status", "invoiced", "נשלחה חשבונית", "final", ""],
  ["payment_status", "paid", "שולם", "final", ""],
  ["payment_status", "not_required", "לא נדרש", "final", ""],
  ["loss_reason", "ordered_internally", "הוזמנה הרצאה ארגונית פנימית", "final", ""],
  ["loss_reason", "stopped_responding", "אין מענה", "final", ""],
  ["loss_reason", "budget", "תקציב", "final", ""],
  ["loss_reason", "mismatch", "אי התאמה", "final", ""],
  ["loss_reason", "alternative_content", "נבחר תוכן חליפי", "final", ""],
  ["loss_reason", "bureaucracy", "בירוקרטיה", "final", ""],
  ["loss_reason", "internal_gap_restart", "פער פנימי (ריסטרט)", "final", ""],
  ["loss_reason", "client_cancelled", "הלקוח ביטל", "final", ""],
  ["loss_reason", "no_lecturer_found", "לא נמצא מרצה מתאים", "final", ""],
  ["loss_reason", "lecturer_cancelled", "המרצה ביטל", "final", ""],
  ["loss_reason", "opened_by_mistake", "נפתחה פעמיים או בטעות", "final", ""],
  ["not_held_reason", "client_cancelled", "הלקוח ביטל", "final", "סיבה לכך שהרצאה מתוכננת לא התקיימה"],
  ["not_held_reason", "lecturer_cancelled", "המרצה ביטל", "final", ""],
  ["not_held_reason", "other", "אחר", "final", ""],
  ["operational_status", "not_started", "לא התחילה", "final", "הרצאה לא התחילה"],
  ["operational_status", "awaiting_assignment", "ממתינה לשיבוץ", "final", "ממתינה לשיבוץ"],
  ["operational_status", "coordinating", "ממתינה לזמינות מרצים", "final", "הרצאה ממתינה לזמינות המרצים"],
  ["operational_status", "availability_received", "התקבלה זמינות מרצים", "final", ""],
  ["operational_status", "assigned", "שובץ מרצה", "final", ""],
  ["operational_status", "completed", "התקיימה", "final", ""],
  ["operational_status", "not_held", "לא התקיימה", "final", ""],
  ["operational_status", "cancelled", "בוטלה", "final", ""],
  ["lecturer_stage", "active", "פעיל", "final", "אפשר להציע ללקוחות ולשבץ"],
  ["lecturer_stage", "onboarding", "בקליטה", "final", "מרצה חדש שעוד לא מוכן, לא מוצע ללקוחות"],
  ["lecturer_stage", "inactive", "לא פעיל", "final", "לא מוצע ללקוחות ולא משובץ"],
  ["lecture_mode", "frontal", "פרונטלי", "final", ""],
  ["lecture_mode", "online", "מקוון", "final", ""],
  ["lecture_mode", "hybrid", "היברידי", "final", ""],
  ["region", "jerusalem", "ירושלים", "final", ""],
  ["region", "safed", "צפת", "final", ""],
  ["region", "kinneret", "כנרת", "final", ""],
  ["region", "jezreel", "יזרעאל", "final", ""],
  ["region", "acre", "עכו", "final", ""],
  ["region", "golan", "גולן", "final", ""],
  ["region", "haifa", "חיפה", "final", ""],
  ["region", "hadera", "חדרה", "final", ""],
  ["region", "sharon", "השרון", "final", ""],
  ["region", "petah_tikva", "פתח תקווה", "final", ""],
  ["region", "ramla", "רמלה", "final", ""],
  ["region", "rehovot", "רחובות", "final", ""],
  ["region", "tel_aviv", "תל אביב", "final", ""],
  ["region", "ashkelon", "אשקלון", "final", ""],
  ["region", "beer_sheva", "באר שבע", "final", ""],
  ["region", "judea_samaria", "יהודה ושומרון", "final", ""],
  ["invoice_type", "exempt_dealer", "עוסק פטור", "final", ""],
  ["invoice_type", "licensed_dealer", "עוסק מורשה", "final", ""],
  ["invoice_type", "company", "חברה", "final", ""],
  ["value_type", "value", "ערך", "final", ""],
  ["value_type", "topic", "נושא ההרצאה", "final", ""],
  ["delivery_status", "draft", "טיוטה", "final", ""],
  ["delivery_status", "sent", "נשלחה", "final", ""],
  ["delivery_status", "delivered", "התקבל", "final", ""],
  ["delivery_status", "opened", "נפתח", "final", ""],
  ["delivery_status", "failed", "נכשל", "final", ""],
  ["delivery_channel", "app", "אפליקציה", "final", ""],
  ["delivery_channel", "whatsapp", "וואטספ", "final", ""],
  ["delivery_channel", "email", "אימייל", "final", ""],
  ["delivery_channel", "phone", "טלפון", "final", ""],
  ["delivery_channel", "meeting", "פגישה", "final", ""],
  ["delivery_channel", "other", "אחר", "final", ""],
  ["answered_by", "lecturer", "המרצה", "final", ""],
  ["answered_by", "admin", "מנהל בשם המרצה", "final", ""],
  ["answer_channel", "app", "אפליקציה", "final", ""],
  ["answer_channel", "phone", "טלפון", "final", ""],
  ["answer_channel", "whatsapp", "וואטסאפ", "final", ""],
  ["answer_channel", "meeting", "פגישה", "final", ""],
  ["answer_channel", "other", "אחר", "final", ""],
  ["answer_kind", "available", "יכול/ה", "final", "סוג התשובה של המרצה — נשמר גם אם הבקשה בוטלה אחר כך"],
  ["answer_kind", "unavailable", "לא יכול/ה", "final", ""],
  ["answer_kind", "alt_proposed", "הציע/ה מועד אחר", "final", ""],
  ["answer_kind", "interested", "מעוניין/ת (מועד פתוח)", "final", "תשובה ״יש לי עניין״ לבקשה בלי מועד"],
  ["answer_kind", "withdrew", "חזר/ה בו/ה", "final", "אמר/ה שיכול/ה ואחר כך שלא"],
  ["availability_request_status", "pending", "ממתינה לתשובה", "final", ""],
  ["availability_request_status", "available", "זמין", "final", ""],
  ["availability_request_status", "unavailable", "לא זמין", "final", ""],
  ["availability_request_status", "cancelled", "בוטלה", "final", ""],
  ["bank_request_status", "pending", "ממתין לאישור", "final", ""],
  ["bank_request_status", "approved", "אושר", "final", ""],
  ["bank_request_status", "rejected", "נדחה", "final", ""],
  ["legal_document_type", "privacy_policy", "מדיניות פרטיות", "final", ""],
];

// הבדלי תצוגה בלבד לפי הקשר (המפתחות זהים). payment_status משמש גם ל-lecturer_payment_status.
const VARIANT_LABELS = {
  lecturer: { payment_status: { invoiced: "המרצה שלח חשבונית" } },
};

export const ENUM_ROWS = ROWS.map(([enumName, value, label, status, note]) => ({ enumName, value, label, status, note }));

const BY_ENUM = new Map();
for (const row of ENUM_ROWS) {
  if (!BY_ENUM.has(row.enumName)) BY_ENUM.set(row.enumName, []);
  BY_ENUM.get(row.enumName).push(row);
}

export const ENUM_NAMES = [...BY_ENUM.keys()];

const labelFor = (row, variant) => VARIANT_LABELS[variant]?.[row.enumName]?.[row.value] || row.label;

// מפתחות הרשימה בסדר הקובץ.
export const valuesOf = (enumName) => (BY_ENUM.get(enumName) || []).map((r) => r.value);

// אפשרויות לתפריט: [{ value, label, note }] בסדר הקובץ.
export const optionsOf = (enumName, variant) =>
  (BY_ENUM.get(enumName) || []).map((r) => ({ value: r.value, label: labelFor(r, variant), note: r.note, status: r.status }));

const find = (enumName, value) => (BY_ENUM.get(enumName) || []).find((r) => r.value === value);

// התווית העברית לתצוגה (וליצוא). ערך ריק → "", ערך לא מוכר → "—": לעולם לא מפתח גולמי.
export function labelOf(enumName, value, variant) {
  if (value === null || value === undefined || value === "") return "";
  const row = find(enumName, value);
  return row ? labelFor(row, variant) : "—";
}

// business_note — טקסט עזרה במסכי ניהול ("" כשאין).
export const noteOf = (enumName, value) => find(enumName, value)?.note || "";

// מקבל מפתח או תווית ומחזיר מפתח (או null) — לשדות שמציגים תוויות.
export function keyOf(enumName, v) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const hit = (BY_ENUM.get(enumName) || []).find((r) => r.value === s || r.label === s);
  return hit ? hit.value : null;
}

// ליצוא: מחליף ערכי enum בתוויות בעברית, בלי לגעת בשמות השדות או בערכים השמורים.
// fieldEnums: { שם_שדה: שם_רשימה } · variants: { שם_שדה: "lecturer" } (אופציונלי).
export function labelizeRow(row, fieldEnums, variants = {}) {
  const out = { ...row };
  for (const [field, enumName] of Object.entries(fieldEnums)) {
    const v = row[field];
    if (Array.isArray(v)) out[field] = v.map((x) => labelOf(enumName, x, variants[field])).join(", ");
    else if (v !== undefined) out[field] = labelOf(enumName, v, variants[field]);
  }
  return out;
}