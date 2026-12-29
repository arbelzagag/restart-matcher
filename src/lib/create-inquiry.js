// יצירת תיק פנייה ידני: לקוח ← איש קשר ← שיוך ← פנייה ← ערכים. הכל דרך שכבת השמירה הרגילה (adminSaveRecord).
// לקוח פרטי: שם הלקוח = שם איש הקשר, ואיש הקשר נוצר ממנו אוטומטית. ארגון: שם הארגון + איש קשר נפרד.
// לקוח פרטי קיים מתנהג כמו ארגון קיים: הפנייה החדשה נפתחת באותו כרטיס לקוח, בלי לקוח כפול.
import { base44 } from "@/api/base44Client";
import { adminSaveRecord } from "@/lib/data-fns";
import { toOpportunityData, formErrorsOf } from "@/lib/new-inquiry";
import { isIndividual } from "@/lib/inquiry";
import { normalizePhone } from "@/lib/schema/fields";
import { adminCreateFromMondayItem } from "@/lib/monday-auto-fns";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const save = (entity, data) => adminSaveRecord({ data: { entity, data } });
const fail = (title, res) => ({ ok: false, title, fieldErrors: formErrorsOf(res.errors) });
const exists = async (entity, id) => !!id && !!(await base44.entities[entity].get(id).catch(() => null));

// הלקוח הפרטי הקיים: זה שנבחר, ואם לא נבחר דבר — לקוח פרטי עם אותו אימייל או טלפון.
// ״לקוח חדש״ שנבחר במפורש — תמיד לקוח חדש.
async function existingIndividual(selectedAccountId, { email, phone }) {
  if (selectedAccountId === "new") return null;
  if (selectedAccountId) {
    const acc = await base44.entities.Account.get(selectedAccountId).catch(() => null);
    return acc?.customer_type === "individual" ? acc : null;
  }
  const or = [email && { email }, phone && { phone: normalizePhone(phone) }].filter(Boolean);
  if (!or.length) return null;
  const [acc] = rowsOf(await base44.entities.Account.filter({ customer_type: "individual", $or: or }, { sort: "created_date", limit: 1 }));
  return acc || null;
}

// איש הקשר של לקוח פרטי קיים: הראשי, אחרת איש קשר עכשווי אחר, ואם אין — נוצר מפרטי הפנייה ונקבע כראשי.
async function individualContact(account, contactData) {
  if (await exists("Contact", account.primary_contact_id)) return { id: account.primary_contact_id };
  const links = rowsOf(await base44.entities.ContactAccount.filter({ account_id: account.id, contact_account_status: "current" }, { limit: 20 }));
  let id = null;
  for (const l of links) if (await exists("Contact", l.contact_id)) { id = l.contact_id; break; }
  if (!id) {
    const con = await save("Contact", contactData);
    if (!con.ok) return { error: fail("איש הקשר לא נוצר", con) };
    const link = await save("ContactAccount", { contact_id: con.record.id, account_id: account.id, contact_account_status: "current" });
    if (!link.ok) return { error: fail("השיוך של איש הקשר ללקוח נכשל", link) };
    id = con.record.id;
  }
  if (account.primary_contact_id !== id)
    await adminSaveRecord({ data: { entity: "Account", id: account.id, data: { primary_contact_id: id } } }).catch(() => null);
  return { id };
}

// monday ({ board, itemId, origin }): פנייה שנפתחה מפריט ב-Monday ("צור באפליקציה", החלטה 18) — הפריט מקושר לפנייה.
export async function createInquiry({ form, complete, selectedAccountId, selectedContactId, phoneMatch, extra = {}, monday = null }) {
  const individual = isIndividual(form);
  const phone = form.phone.trim() || undefined;
  const email = form.email?.trim() || undefined;
  let accountId = !individual && selectedAccountId && selectedAccountId !== "new" ? selectedAccountId : null;
  let contactId = individual ? null : selectedContactId === "new" ? null : selectedContactId || phoneMatch?.id || null;
  let isCurrent = false;

  if (individual) {
    const existing = await existingIndividual(selectedAccountId, { email, phone });
    if (existing) {
      accountId = existing.id;
      const con = await individualContact(existing, { full_name: form.contactName.trim(), phone, email, contact_status: "active" });
      if (con.error) return con.error;
      contactId = con.id;
    } else {
      const res = await save("Account", { account_name: form.contactName.trim(), customer_type: "individual", phone, email });
      if (!res.ok) return fail("הלקוח לא נוצר", res);
      accountId = res.record.id;
      contactId = (await base44.entities.Account.get(accountId)).primary_contact_id || null;
    }
    isCurrent = !!contactId;
  } else {
    if (!accountId) {
      const res = await save("Account", { account_name: form.orgName.trim(), customer_type: "organization" });
      if (!res.ok) return fail("הלקוח לא נוצר", res);
      accountId = res.record.id;
    }
    if (!contactId) {
      const res = await save("Contact", { full_name: form.contactName.trim(), phone, email, contact_status: "active" });
      if (!res.ok) return fail("איש הקשר לא נוצר", res);
      contactId = res.record.id;
    }
    const links = rowsOf(await base44.entities.ContactAccount.filter({ contact_id: contactId, account_id: accountId }, { limit: 10 }));
    isCurrent = links.some((l) => l.contact_account_status === "current");
    if (!links.length) {
      let res = await save("ContactAccount", { contact_id: contactId, account_id: accountId, contact_account_status: "current" });
      if (res.ok) isCurrent = true;
      else {
        res = await save("ContactAccount", { contact_id: contactId, account_id: accountId, contact_account_status: "historical" });
        if (!res.ok) return fail("השיוך של איש הקשר ללקוח נכשל", res);
      }
    }
  }

  const requester = { requester_name: form.contactName.trim() || undefined, requester_phone: phone, requester_email: email };
  if (contactId && !isCurrent) Object.assign(requester, { contact_review_needed: true, contact_review_note: "איש הקשר משויך כרגע ללקוח אחר" });
  const opportunity = { ...toOpportunityData(form, { accountId, contactId: isCurrent ? contactId : null, complete }), ...requester, ...extra };
  const res = monday ? await adminCreateFromMondayItem({ data: { ...monday, data: opportunity } }) : await save("Opportunity", opportunity);
  if (!res.ok) return fail("הפנייה לא נשמרה", res);
  const linked = monday ? { monday: res.monday } : {};
  for (const value_id of form.valueIds || []) {
    const link = await save("OpportunityValue", { opportunity_id: res.record.id, value_id });
    if (!link.ok) return { ok: true, opportunityId: res.record.id, accountId, warning: "חלק מהערכים לא נשמרו", ...linked };
  }
  return { ok: true, opportunityId: res.record.id, accountId, ...linked };
}