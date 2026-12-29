// ── כלי פיתוח: דוח צל. עזרים משותפים לבורד המכירות ולבורד ההרצאות (שניהם מול פנייה ב-Base44). ──
import { labelOf } from "@/lib/enum-labels";
import { base44Instant, blank, emailKey, nameKey, toE164 } from "@/lib/monday/shadow/values";

// איש הקשר של הפנייה: הרשומה ב-Contact אם מקושרת, אחרת הפרטים שנשמרו בפנייה.
export const contactOf = (o, ctx) => ctx.contacts?.get(String(o.requester_contact_id)) || null;
export const contactName = (o, ctx) => contactOf(o, ctx)?.full_name || o.requester_name || null;
export const contactEmail = (o, ctx) => contactOf(o, ctx)?.email || o.requester_email || null;
export const contactPhone = (o, ctx) => contactOf(o, ctx)?.phone || o.requester_phone || null;

export const accountOf = (o, ctx) => ctx.accounts?.get(String(o.account_id)) || null;
export const lecturerName = (id, ctx) => (id ? ctx.lecturers?.get(String(id))?.full_name || null : null);

// סוג גוף / פרטי-חברה (החלטה 11): הקטגוריה של הלקוח. לקוח פרטי בלי קטגוריה ← "פרטי".
export function categoryLabels(account) {
  if (!account) return [];
  if (!blank(account.account_category)) return [labelOf("account_category", account.account_category)];
  return account.customer_type === "individual" ? ["פרטי"] : [];
}

export const salesStatusText = (o) =>
  [labelOf("sales_status", o.sales_status), o.sales_status === "approved" ? labelOf("operational_status", o.operational_status) : ""].filter(Boolean).join(" · ") || null;

// מפתחות להתאמה חלשה (הצעה לקישור): שם + תאריך, או מייל איש הקשר.
export const dayOf = (stamp) => (stamp ? String(stamp).slice(0, 10) : null);
export const joinKey = (...parts) => (parts.every((p) => !blank(p)) ? parts.map((p) => nameKey(p)).join("|") : null);
// מפתח התאמה למספר פנייה (26.12): מספר שלם חיובי בלבד.
export const inquiryKey = (v) => {
  const n = blank(v) ? NaN : Number(v);
  return Number.isInteger(n) && n > 0 ? String(n) : null;
};
export const requesterEmailKey = (o, ctx) => emailKey(contactEmail(o, ctx)) || null;
export const requesterPhoneKey = (o, ctx) => toE164(contactPhone(o, ctx)) || null;
export const confirmedDay = (o) => dayOf(base44Instant(o.confirmed_datetime));
