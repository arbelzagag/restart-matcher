// מפרט השדות של כל ישות (לפי ה-DBML): סוג, חובה, enum, קישור, סכום, טלפון, אימייל, אתר, ספרות.
// t: string | text | int | number | bool | date | datetime | time | strings
// enum / arr: שם רשימה ב-ENUMS · ref: הישות שהשדה מצביע עליה · lang: קודי ISO 639-1
import { DIGIT_LIMITS } from "@/lib/schema/fields";

const s = { t: "string" };
const email = { t: "string", email: true };
const url = { t: "string", url: true };
const digitsOf = (key) => ({ t: "string", digits: DIGIT_LIMITS[key] });
const mid = { t: "string" }; // monday_item_id
const ref = (entity, required) => ({ t: "string", ref: entity, required });
// קישור «רך»: נבדק רק כשהשדה עצמו משתנה. קישור ישן לרשומה שנמחקה לא חוסם שמירה של שאר השדות.
const softRef = (entity, required) => ({ ...ref(entity, required), soft: true });
const en = (name, required) => ({ t: "string", enumOf: name, required });
const dt = { t: "datetime" };
const money = { t: "number", money: true, min: 0 };
const phone = { t: "string", phone: true };
const bool = { t: "bool" };

export const SPECS = {
  Account: {
    monday_item_id: mid,
    account_name: { t: "string", required: true },
    customer_type: en("customer_type"),
    registration_number: s,
    registration_number_type: en("registration_number_type"),
    registration_country: s,
    website_domain: url,
    primary_contact_id: ref("Contact"),
    account_status: en("account_status"),
    account_category: en("account_category"),
    industry: { t: "strings", arrOf: "industry" },
    address: s,
    phone,
    email,
    internal_notes: s,
  },
  Contact: {
    monday_item_id: mid,
    full_name: { t: "string", required: true },
    email,
    phone,
    job_title: en("job_title"),
    department: s,
    contact_status: en("contact_status"),
    preferred_contact_channel: en("contact_channel"),
  },
  ContactAccount: {
    contact_id: ref("Contact", true),
    account_id: ref("Account", true),
    contact_account_status: en("contact_account_status", true),
  },
  Opportunity: {
    monday_item_id: mid,
    inquiry_number: { t: "int", min: 1 },
    account_id: ref("Account", true),
    requester_contact_id: ref("Contact"),
    opportunity_title: { t: "string", required: true },
    inquiry_source: en("inquiry_source"),
    requested_topic: s,
    // המרצה שהלקוח ביקש — מידע היסטורי. מרצה שנמחק (למשל בלוח הבקרה של Base44) לא חוסם עדכונים לפנייה.
    // המרצה המשובץ (assigned_lecturer_id) נשאר בבדיקה המלאה.
    requested_lecturer_id: softRef("Lecturer"),
    preferred_lecturer_ids: { t: "strings" },
    allow_alternatives: bool,
    requested_date: { t: "date" },
    requested_time: { t: "time" },
    requested_location: s,
    requested_location_place_id: s,
    requested_location_lat: { t: "number", min: -90, max: 90 },
    requested_location_lng: { t: "number", min: -180, max: 180 },
    lecture_format: s,
    attendees_text: s,
    client_notes: s,
    confirmed_fields: { t: "strings" },
    call_completed_at: dt,
    intake_required_fields: { t: "strings" },
    form_answers: { t: "strings" },
    audience_description: s,
    estimated_attendees: { t: "int", min: 0 },
    attendees_range: en("attendees_range"),
    event_purpose: s,
    lead_source: en("lead_source"),
    is_accessible: bool,
    is_volunteer: bool,
    invitation_sent: bool,
    internal_notes: s,
    loss_reason: en("loss_reason"),
    close_note: s,
    not_held_reason: en("not_held_reason"),
    sales_status: { ...en("sales_status", true), default: "new" },
    operational_status: { ...en("operational_status", true), default: "not_started" },
    quoted_amount: { t: "number", money: true },
    currency: s,
    client_payment_status: en("payment_status"),
    client_payment_date: { t: "date" },
    client_payment_amount: money,
    client_payment_note: s,
    lecturer_fee: money,
    lecturer_payment_status: en("payment_status"),
    actual_attendees: { t: "int", min: 0 },
    approved_at: dt,
    assigned_lecturer_id: ref("Lecturer"),
    confirmed_datetime: dt,
    confirmed_location: s,
    completed_at: dt,
    next_action: s,
    next_followup_at: dt,
    no_client_charge: bool,
    client_details_confirmed_at: dt,
    client_details_confirmed_by: s,
    requester_name: s,
    requester_email: email,
    requester_phone: phone,
    contact_review_needed: bool,
    contact_review_note: s,
  },
  Lecturer: {
    monday_item_id: mid,
    user_id: ref("User"),
    full_name: { t: "string", required: true },
    email,
    phone,
    lecturer_stage: { ...en("lecturer_stage", true), default: "onboarding" },
    bio: s,
    regions: { t: "strings", arrOf: "region" },
    lecture_modes: { t: "strings", arrOf: "lecture_mode" },
    languages: { t: "strings", lang: true },
    preferred_contact_channel: en("contact_channel"),
    profile_media_url: s,
    internal_notes: s,
    account_holder: s,
    bank_name: s,
    bank_branch: digitsOf("bank_branch"),
    bank_branch_name: s,
    bank_account_number: digitsOf("bank_account_number"),
    invoice_type: en("invoice_type"),
    invoice_name: s,
    business_id: digitsOf("business_id"),
  },
  Value: {
    monday_label_id: s,
    value_name: { t: "string", required: true },
    value_type: en("value_type", true),
    is_hidden: bool,
  },
  LecturerTopic: {
    lecturer_id: ref("Lecturer", true),
    value_id: ref("Value", true),
    is_active: { t: "bool", required: true, default: true },
  },
  OpportunityValue: {
    opportunity_id: ref("Opportunity", true),
    value_id: ref("Value", true),
  },
  AvailabilityCheck: {
    monday_item_id: mid,
    opportunity_id: ref("Opportunity", true),
    // מרצה שנמחק: הבקשה הישנה שלו עדיין נסגרת (למשל בהחלפת מרצה משובץ). בקשה חדשה נבדקת במלואה.
    lecturer_id: softRef("Lecturer", true),
    availability_request_status: { ...en("availability_request_status", true), default: "pending" },
    delivery_status: { ...en("delivery_status", true), default: "draft" },
    delivery_channel: en("delivery_channel"),
    offered_fee: money,
    sent_at: dt,
    responded_at: dt,
    proposed_datetime: dt,
    response_note: s,
    answered_by: en("answered_by"),
    answer_channel: en("answer_channel"),
    alt_datetime: dt,
    // לדוחות: סוג התשובה (נשמר גם אחרי ביטול), ולמה המרצה לא יכול (לא חובה; מפתח מרשימת הסיבות בהגדרות).
    answer_kind: en("answer_kind"),
    decline_reason: s,
    decline_note: s,
    previous_proposed_datetime: dt,
    previous_answer: en("availability_request_status"),
  },
  LecturerContent: {
    monday_item_id: mid,
    lecturer_id: ref("Lecturer", true),
    lecture_title: { t: "string", required: true },
    short_description: s,
    topics_tags: { t: "strings" },
    duration_minutes: { t: "int", min: 1 },
    is_active: { t: "bool", required: true, default: true },
  },
  // מסמכים משפטיים בגרסאות (כרגע: מדיניות פרטיות). לכל סוג — לכל היותר גרסה אחת is_current, נאכף בקוד
  // (src/lib/legal-documents.server.js). גרסה שכבר אושרה לא עורכים — יוצרים גרסה חדשה ומסמנים אותה כנוכחית.
  LegalDocument: {
    document_type: en("legal_document_type", true),
    title: { t: "string", required: true },
    url: { t: "string", url: true, required: true },
    version_label: s,
    effective_date: { t: "date" },
    is_current: { t: "bool", required: true, default: false },
  },
  // אישור של מרצה לגרסה מסוימת של מסמך. רשומה לכל אישור (היסטוריה משפטית); document_url נשמר כצילום של מה שאושר.
  // ישות עצמאית: מזהים בלבד, אין קשרים אוטומטיים במסד, ואין מחיקה מדורגת — תיעוד האישור נשמר גם אם המרצה נמחק.
  LecturerConsent: {
    lecturer_id: ref("Lecturer", true),
    document_id: ref("LegalDocument", true),
    document_type: en("legal_document_type", true),
    document_url: { t: "string", required: true },
    accepted_at: { ...dt, required: true },
    user_id: s,
  },
  BankUpdateRequest: {
    lecturer_id: ref("Lecturer", true),
    account_holder: s,
    bank_name: s,
    bank_branch: digitsOf("bank_branch"),
    bank_branch_name: s,
    bank_account_number: digitsOf("bank_account_number"),
    invoice_type: en("invoice_type"),
    invoice_name: s,
    business_id: digitsOf("business_id"),
    request_status: { ...en("bank_request_status", true), default: "pending" },
    requested_by_id: s,
    decided_at: dt,
  },
  // שינויים שמרצה עשה בעצמו בפרופיל ועוד לא נצפו (או נצפו לאחרונה) — להתראה לצוות, בלי אישור.
  // רשומה פתוחה אחת לכל מרצה (בלי seen_at). previous_values: JSON של הערכים שלפני השינוי (בלי פרטי בנק).
  // ישות עצמאית: lecturer_id ו-seen_by_id הם מזהים בלבד, אין קשרים אוטומטיים במסד. הקשר היחיד בקוד: CASCADE ממרצה (למטה).
  // הלוגיקה: src/lib/lecturer-change.server.js + src/lib/lecturer-change-fns.js · RLS: קריאה למנהל בלבד, אין כתיבה ישירה.
  LecturerChange: {
    lecturer_id: ref("Lecturer", true),
    changed_fields: { t: "strings" },
    previous_values: s,
    last_changed_at: dt,
    seen_at: dt,
    seen_by_id: s,
  },
  LecturerNotification: {
    lecturer_id: ref("Lecturer", true),
    opportunity_id: ref("Opportunity", true),
    kind: { t: "string", required: true },
    title: { t: "string", required: true },
    message: { t: "string", required: true },
    read_at: dt,
  },
  AdminNotification: {
    kind: { t: "string", required: true },
    opportunity_id: ref("Opportunity", true),
    lecturer_id: ref("Lecturer"),
    answer: s,
    note: s,
    event_at: { ...dt, required: true },
    event_key: { t: "string", required: true },
    read_at: dt,
  },
  CustomerActivity: {
    opportunity_id: ref("Opportunity", true),
    activity_type: { t: "string", required: true },
    outcome: { t: "string", required: true },
    summary: { t: "text", required: true },
    author_id: s,
    author_name: s,
    followup_at: dt,
    followup_action: s,
  },
};

// צירופים ייחודיים (ישויות קישור ומאגר הערכים).
export const UNIQUE = {
  ContactAccount: [["contact_id", "account_id"]],
  LecturerTopic: [["lecturer_id", "value_id"]],
  OpportunityValue: [["opportunity_id", "value_id"]],
  Value: [["value_type", "value_name"]],
  LecturerNotification: [["lecturer_id", "opportunity_id", "kind"]],
  AdminNotification: [["event_key"]],
};

// מחיקה מדורגת: מוחקים יחד את רשומות הילד.
// LecturerChange: השינויים של מרצה נמחקים איתו, כדי שמרצה שנמחק לא יישאר במונה בתפריט.
// שימו לב: מחיקת מרצה מריצה מחיקה גם בטבלת LecturerChange — הטבלה חייבת להיות קיימת במסד
// (base44/entities/LecturerChange.jsonc, נוצרה דרך ה-builder), אחרת מחיקת מרצה תיכשל.
export const CASCADE = {
  Opportunity: [["AvailabilityCheck", "opportunity_id"], ["OpportunityValue", "opportunity_id"], ["CustomerActivity", "opportunity_id"], ["AdminNotification", "opportunity_id"]],
  Lecturer: [["LecturerTopic", "lecturer_id"], ["LecturerContent", "lecturer_id"], ["LecturerChange", "lecturer_id"]],
};

// מחיקה חסומה: כל הצבעה אחרת על הרשומה.
export const RESTRICT = {
  Account: [["Opportunity", "account_id"], ["ContactAccount", "account_id"]],
  Contact: [["ContactAccount", "contact_id"], ["Account", "primary_contact_id"], ["Opportunity", "requester_contact_id"]],
  Lecturer: [["Opportunity", "requested_lecturer_id"], ["Opportunity", "assigned_lecturer_id"], ["AvailabilityCheck", "lecturer_id"]],
  Value: [["LecturerTopic", "value_id"], ["OpportunityValue", "value_id"]],
  Opportunity: [],
};

export const ENTITY_NAMES = Object.keys(SPECS);

export const ENTITY_LABELS = {
  Account: "לקוח", Contact: "איש קשר", ContactAccount: "שיוך איש קשר ללקוח", Opportunity: "הזדמנות",
  Lecturer: "מרצה", Value: "ערך", LecturerTopic: "נושא מרצה", OpportunityValue: "ערך הזדמנות",
  AvailabilityCheck: "בקשת זמינות", LecturerContent: "תוכן מרצה",
  BankUpdateRequest: "בקשת עדכון בנק",
  LegalDocument: "מסמך משפטי",
  LecturerConsent: "אישור מרצה למסמך",
  LecturerNotification: "הודעה למרצה",
  CustomerActivity: "תיעוד פעילות",
  AdminNotification: "התראה לצוות",
  LecturerChange: "שינוי בפרופיל מרצה",
};