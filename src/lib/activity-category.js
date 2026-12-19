// סיווג שורות היומן לפי מה שחשוב לניר: שלב, מרצים, מחיר, מועד ומקום, לקוח, קשר עם הלקוח.
// משותף לשרת (מה דורש תשומת לב) ולממשק (ציר הזמן והסינון).

export const PRICE_FIELDS = ["quoted_amount", "lecturer_fee", "no_client_charge", "is_volunteer"];
export const SCHEDULE_FIELDS = ["requested_date", "requested_time", "confirmed_datetime", "requested_location", "confirmed_location", "lecture_format"];
const STAGE_FIELDS = ["sales_status", "operational_status", "call_completed_at", "loss_reason"];
// שינויים שהמערכת עושה לבד ואין בהם מידע חדש לניר.
const QUIET_FIELDS = new Set(["attendees_range", "client_payment_status", "primary_contact_id", "account_status", "preferred_lecturer_ids", "requested_lecturer_id"]);

export const CATEGORIES = {
  stage: { label: "שלב" },
  lecturer: { label: "מרצים" },
  price: { label: "מחיר" },
  schedule: { label: "מועד ומקום" },
  contact: { label: "קשר עם הלקוח" },
  client: { label: "פרטי הלקוח" },
  details: { label: "פרטי ההרצאה" },
};

const any = (fields, list) => fields.some((f) => list.includes(f));

// row: { entity, action, fields, kind }. מחזיר { category, quiet }.
export function categoryOf(row) {
  const fields = row.fields || [];
  const { entity, action } = row;
  if (entity === "AvailabilityCheck" || entity === "Lecturer") return { category: "lecturer", quiet: false };
  if (entity === "CustomerActivity") return { category: "contact", quiet: false };
  if (entity === "Account" || entity === "Contact") {
    // לקוח ואיש קשר שנוצרו יחד עם הפנייה (מהטופס או אוטומטית) — ״נפתחה פנייה״ מספיק.
    const quiet = action === "create" ? row.kind !== "admin" : fields.every((f) => QUIET_FIELDS.has(f));
    return { category: "client", quiet };
  }
  if (entity === "Opportunity") {
    if (action === "create" || action === "delete") return { category: "stage", quiet: false };
    if (fields.includes("assigned_lecturer_id")) return { category: "lecturer", quiet: false };
    if (any(fields, STAGE_FIELDS)) return { category: "stage", quiet: false };
    if (any(fields, PRICE_FIELDS)) return { category: "price", quiet: false };
    if (any(fields, SCHEDULE_FIELDS)) return { category: "schedule", quiet: false };
    return { category: "details", quiet: fields.length > 0 && fields.every((f) => QUIET_FIELDS.has(f)) };
  }
  return { category: "details", quiet: false };
}

// מסנני היומן המלא.
export const FILTERS = [
  { key: "", label: "הכל" },
  { key: "lecturer", label: "מרצים" },
  { key: "price", label: "מחיר ומועד" },
  { key: "today", label: "היום" },
];

export function matchesFilter(row, filter, now = new Date()) {
  if (!filter) return true;
  if (filter === "lecturer") return row.category === "lecturer" || row.kind === "lecturer";
  if (filter === "price") return row.category === "price" || row.category === "schedule";
  if (filter === "today") return !!row.at && new Date(row.at).toDateString() === now.toDateString();
  return true;
}
