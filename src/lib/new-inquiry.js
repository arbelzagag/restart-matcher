// טופס פנייה חדשה — שדות, מה חסר לשלב 1, ומיפוי לשמירה.
import { FIELDS_BY_STATUS } from "@/components/admin/card-actions/ConversationGuide";

export const EMPTY_FORM = {
  orgName: "", contactName: "", phone: "", topic: "", date: "", time: "",
  location: "", audience: "", participants: "", fee: "", notes: "",
};

// מפתחות ההנחיה של שלב "חדשה" ← שדות הטופס.
const GUIDE_TO_FORM = { org: "orgName", contact: "phone", topic: "topic", date: "date", time: "time", participants: "participants", fee: "fee" };

export const REQUIRED_TO_CREATE = ["orgName", "phone"];

export function missingOf(form) {
  return FIELDS_BY_STATUS["חדשה"]
    .map((f) => ({ key: GUIDE_TO_FORM[f.key], label: f.label }))
    .filter((f) => f.key && !String(form[f.key] || "").trim());
}

const trimOrNull = (v) => String(v || "").trim() || null;

export function toOpportunityData(form, { accountId, contactId, complete }) {
  const fee = form.fee ? Number(form.fee) : null;
  return {
    account_id: accountId,
    requester_contact_id: contactId,
    // שם הפנייה — תמיד שם הארגון (בלקוח פרטי: שם איש הקשר), לא נושא ההרצאה.
    opportunity_title: form.orgName.trim() || form.contactName.trim() || "פנייה",
    requested_topic: trimOrNull(form.topic),
    requested_date: form.date || null,
    requested_time: form.time || null,
    requested_location: trimOrNull(form.location),
    audience_description: trimOrNull(form.audience),
    estimated_attendees: form.participants ? Number(form.participants) : null,
    quoted_amount: fee,
    currency: fee != null ? "ILS" : null,
    internal_notes: trimOrNull(form.notes),
    inquiry_source: "phone",
    // השלמה: הפרטים נסגרו מול הלקוח ← בירור וסגירת פרטים. טיוטה: נשארת פנייה חדשה.
    sales_status: complete ? "in_review" : "new",
  };
}

// שגיאות שמירה לפי שדה ברשומה ← שדה בטופס.
const ERROR_FIELDS = {
  account_name: "orgName", phone: "phone", email: "email", full_name: "contactName",
  requester_name: "contactName", requester_phone: "phone", requester_email: "email", account_id: "customerType",
  opportunity_title: "orgName", requested_topic: "topic", requested_date: "date", requested_time: "time",
  requested_location: "location", audience_description: "audience", estimated_attendees: "participants",
  quoted_amount: "fee", internal_notes: "notes",
};

export function formErrorsOf(errors = {}) {
  const out = {};
  Object.entries(errors).forEach(([field, msg]) => {
    out[ERROR_FIELDS[field] || "_form"] = msg;
  });
  return out;
}