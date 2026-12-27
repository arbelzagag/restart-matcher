// סיווג שורות היומן לקטגוריות: כל שורה ביומן שייכת לקטגוריה אחת בדיוק, ולרוב גם מקבלת תגית קצרה
// (למשל ״יכול/ה״, ״פרטי בנק״, ״טופס האתר״). משותף לשרת (מה דורש תשומת לב) ולממשק (המונים, הסינון וציר הזמן).

export const PRICE_FIELDS = ["quoted_amount", "lecturer_fee", "no_client_charge", "is_volunteer"];
const PAYMENT_FIELDS = ["client_payment_status", "lecturer_payment_status"];
export const SCHEDULE_FIELDS = ["requested_date", "requested_time", "confirmed_datetime", "requested_location", "confirmed_location", "lecture_format"];
const STAGE_FIELDS = ["sales_status", "operational_status", "call_completed_at", "loss_reason"];
const FOLLOWUP_FIELDS = ["next_followup_at", "next_action"];
// פרטי המרצה שניר צריך לדעת עליהם מיד: איך יוצרים קשר ולאן משלמים.
export const BANK_FIELDS = ["account_holder", "bank_name", "bank_branch", "bank_branch_name", "bank_account_number", "invoice_type", "invoice_name", "business_id"];
export const LECTURER_CONTACT_FIELDS = ["full_name", "phone", "email", "preferred_contact_channel"];
// שינויים שהמערכת עושה לבד ואין בהם מידע חדש לניר.
const QUIET_FIELDS = new Set(["attendees_range", "client_payment_status", "primary_contact_id", "account_status", "preferred_lecturer_ids", "requested_lecturer_id"]);

// הסדר כאן הוא סדר הכרטיסים בעמוד היומן.
export const CATEGORIES = {
  new_inquiry: { label: "פניות חדשות" },
  availability: { label: "זמינות מרצים" },
  assignment: { label: "שיבוץ מרצים" },
  lecturer_profile: { label: "פרופיל מרצים" },
  stage: { label: "שלבים וסטטוס" },
  price: { label: "מחיר ותשלומים" },
  schedule: { label: "מועד ומקום" },
  contact: { label: "קשר עם הלקוח" },
  client: { label: "פרטי לקוח" },
  details: { label: "פרטי ההרצאה" },
};
export const CATEGORY_KEYS = Object.keys(CATEGORIES);

const any = (fields, list) => fields.some((f) => list.includes(f));

// row: { entity, action, fields, kind }. מחזיר { category, quiet }.
export function categoryOf(row) {
  const fields = row.fields || [];
  const { entity, action } = row;
  if (entity === "AvailabilityCheck") return { category: "availability", quiet: false };
  if (entity === "Lecturer") return { category: "lecturer_profile", quiet: false };
  if (entity === "CustomerActivity") return { category: "contact", quiet: false };
  if (entity === "Account" || entity === "Contact") {
    // לקוח ואיש קשר שנוצרו יחד עם הפנייה (מהטופס או אוטומטית) — ״נפתחה פנייה״ מספיק.
    const quiet = action === "create" ? row.kind !== "admin" : fields.every((f) => QUIET_FIELDS.has(f));
    return { category: "client", quiet };
  }
  if (entity === "Opportunity") {
    if (action === "create") return { category: "new_inquiry", quiet: false };
    if (action === "delete") return { category: "stage", quiet: false };
    if (fields.includes("assigned_lecturer_id")) return { category: "assignment", quiet: false };
    if (any(fields, STAGE_FIELDS)) return { category: "stage", quiet: false };
    if (any(fields, PRICE_FIELDS) || any(fields, PAYMENT_FIELDS)) {
      // תשלום לקוח שמשתנה לבד הוא טכני; כשמנהל סימן אותו (״הלקוח שילם״ / חזרה ללוח) — זו פעולה שמוצגת.
      const manualPaid = row.kind === "admin" && fields.length === 1 && fields[0] === "client_payment_status";
      return { category: "price", quiet: !manualPaid && fields.every((f) => QUIET_FIELDS.has(f)) };
    }
    if (any(fields, SCHEDULE_FIELDS)) return { category: "schedule", quiet: false };
    if (any(fields, FOLLOWUP_FIELDS)) return { category: "contact", quiet: false };
    return { category: "details", quiet: fields.length > 0 && fields.every((f) => QUIET_FIELDS.has(f)) };
  }
  return { category: "details", quiet: false };
}

// תגיות: מה בדיוק קרה בתוך הקטגוריה. tone קובע את הצבע בממשק.
export const TAGS = {
  form: { label: "טופס האתר", tone: "info" },
  manual: { label: "נפתחה ידנית", tone: "neutral" },
  monday: { label: "ממאנדיי", tone: "neutral" },
  sent: { label: "נשלחה בקשה", tone: "neutral" },
  available: { label: "יכול/ה", tone: "good" },
  unavailable: { label: "לא יכול/ה", tone: "bad" },
  alt_date: { label: "הציע/ה מועד אחר", tone: "warn" },
  cancelled: { label: "הבקשה בוטלה", tone: "neutral" },
  bank: { label: "פרטי בנק", tone: "warn" },
  lecturer_contact: { label: "פרטי קשר", tone: "info" },
  profile: { label: "פרופיל", tone: "neutral" },
};

// התגית נגזרת מהמשפט שהיומן עצמו כתב (activity-log.server.js), כך שהיא עובדת גם על היסטוריה קיימת.
export function tagOf(row) {
  const { category, kind, summary = "", fields = [] } = row;
  if (category === "new_inquiry") return kind === "public_form" ? "form" : kind === "monday" ? "monday" : "manual";
  if (category === "availability") {
    if (summary.includes("מועד חלופי")) return "alt_date";
    if (summary.includes("ענה/תה: לא זמין")) return "unavailable";
    if (summary.includes("ענה/תה: זמין")) return "available";
    if (summary.includes("בוטלה")) return "cancelled";
    if (summary.startsWith("נשלחה")) return "sent";
    return null;
  }
  if (category === "lecturer_profile") {
    if (any(fields, BANK_FIELDS)) return "bank";
    if (any(fields, LECTURER_CONTACT_FIELDS)) return "lecturer_contact";
    return "profile";
  }
  return null;
}

// תקופות למונים ולרשימה.
export const PERIODS = [
  { key: "today", label: "היום" },
  { key: "week", label: "7 ימים" },
  { key: "month", label: "30 יום" },
];

export function inPeriod(at, period, now = new Date()) {
  if (!at) return false;
  const d = new Date(at);
  if (period === "today") return d.toDateString() === now.toDateString();
  const days = period === "month" ? 30 : 7;
  return now - d <= days * 86400000;
}

// כמה שורות (לא טכניות) בכל קטגוריה, וכמה פניות חדשות מכל מקור.
export function countByCategory(rows) {
  const counts = Object.fromEntries(CATEGORY_KEYS.map((k) => [k, 0]));
  const tags = {};
  for (const r of rows) {
    if (r.quiet) continue;
    counts[r.category] = (counts[r.category] || 0) + 1;
    if (r.tag) tags[r.tag] = (tags[r.tag] || 0) + 1;
  }
  return { counts, tags };
}

// category: מפתח קטגוריה או "" לכולן. tag: תגית בתוך הקטגוריה או "".
export function matchesFilter(row, { category = "", tag = "" } = {}) {
  if (category && row.category !== category) return false;
  if (tag && row.tag !== tag) return false;
  return true;
}
