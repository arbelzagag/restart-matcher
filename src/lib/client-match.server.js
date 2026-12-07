// איתור לקוח / איש קשר קיימים — כדי שפנייה חוזרת מאותו לקוח לא תיצור כרטיס כפול.
import { normalizePhone } from "@/lib/schema/fields";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// הטלפון נשמר מנורמל (+972…) — משווים באותו פורמט.
const byEmailOrPhone = (email, phone) => [email && { email: email.trim() }, phone && { phone: normalizePhone(phone) }].filter(Boolean);

// לקוח פרטי — לפי אימייל או טלפון.
export async function findIndividualAccount(service, { email, phone }) {
  const or = byEmailOrPhone(email, phone);
  if (!or.length) return null;
  const rows = rowsOf(await service.entities.Account.filter({ customer_type: "individual", $or: or }, { sort: "created_date", limit: 1 }));
  return rows[0] || null;
}

// ארגון — לפי שם הארגון המדויק.
export async function findOrgAccount(service, name) {
  if (!name) return null;
  const rows = rowsOf(await service.entities.Account.filter({ customer_type: "organization", account_name: name.trim() }, { sort: "created_date", limit: 1 }));
  return rows[0] || null;
}

// איש קשר — לפי אימייל או טלפון.
export async function findContact(service, { email, phone }) {
  const or = byEmailOrPhone(email, phone);
  if (!or.length) return null;
  const rows = rowsOf(await service.entities.Contact.filter({ $or: or }, { sort: "created_date", limit: 1 }));
  return rows[0] || null;
}

// הלקוח שאיש הקשר משויך אליו כרגע (שיוך עכשווי) — או null.
export async function currentAccountOf(service, contactId) {
  const [link] = rowsOf(await service.entities.ContactAccount.filter({ contact_id: contactId, contact_account_status: "current" }, { limit: 1 }));
  return link ? service.entities.Account.get(link.account_id).catch(() => ({ id: link.account_id })) : null;
}

// שיוך קיים (עכשווי או היסטורי) בין איש קשר ללקוח — או null.
export async function linkOf(service, contactId, accountId) {
  const [link] = rowsOf(await service.entities.ContactAccount.filter({ contact_id: contactId, account_id: accountId }, { limit: 1 }));
  return link || null;
}