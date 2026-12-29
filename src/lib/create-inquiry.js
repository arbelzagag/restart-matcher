// יצירת תיק פנייה ידני: לקוח ← איש קשר ← שיוך ← פנייה ← ערכים. הכל דרך שכבת השמירה הרגילה (adminSaveRecord).
// לקוח פרטי: שם הלקוח = שם איש הקשר, ואיש הקשר נוצר ממנו אוטומטית. ארגון: שם הארגון + איש קשר נפרד.
import { base44 } from "@/api/base44Client";
import { adminSaveRecord } from "@/lib/data-fns";
import { toOpportunityData, formErrorsOf } from "@/lib/new-inquiry";
import { isIndividual } from "@/lib/inquiry";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const save = (entity, data, id) => adminSaveRecord({ data: { entity, id, data } });
const sameName = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
const fail = (title, res) => ({ ok: false, title, fieldErrors: formErrorsOf(res.errors) });

export async function createInquiry({ form, complete, selectedAccountId, selectedContactId, phoneMatch, extra = {} }) {
  const individual = isIndividual(form);
  const phone = form.phone.trim() || undefined;
  const email = form.email?.trim() || undefined;
  let accountId = selectedAccountId && selectedAccountId !== "new" ? selectedAccountId : null;
  let contactId = individual ? null : selectedContactId === "new" ? null : selectedContactId || phoneMatch?.id || null;
  let isCurrent = false;

  let account = accountId ? await base44.entities.Account.get(accountId) : null;
  // לקוח פרטי: ממשיכים עם הלקוח שנבחר רק כשזה אותו אדם (שם הלקוח או איש הקשר שלו, ולא ארגון). אחרת נוצר לקוח חדש.
  if (individual && account) {
    const primary = account.primary_contact_id ? await base44.entities.Contact.get(account.primary_contact_id).catch(() => null) : null;
    const samePerson = [account.account_name, primary?.full_name].some((name) => sameName(name, form.contactName));
    if (account.customer_type === "organization" || !samePerson) {
      account = null;
      accountId = null;
    }
  }
  // לקוח קיים שאין לו סוג (למשל מ״לקוח חדש״): שומרים את הסוג שסומן בפנייה — בלעדיו השרת דוחה אותה.
  if (account && !account.customer_type) {
    const res = await save("Account", { customer_type: individual ? "individual" : "organization" }, account.id);
    if (!res.ok) return fail("סוג הלקוח לא נשמר", res);
    account = await base44.entities.Account.get(account.id);
  }
  const reused = !!account;

  if (individual) {
    if (!accountId) {
      const res = await save("Account", { account_name: form.contactName.trim(), customer_type: "individual", phone, email });
      if (!res.ok) return fail("הלקוח לא נוצר", res);
      accountId = res.record.id;
      account = await base44.entities.Account.get(accountId);
    }
    contactId = account.primary_contact_id || null;
    if (!contactId && reused) {
      const [link] = rowsOf(await base44.entities.ContactAccount.filter({ account_id: accountId, contact_account_status: "current" }, { limit: 1 }));
      contactId = link?.contact_id || null;
    }
    isCurrent = !!contactId;
  } else {
    if (!accountId) {
      const res = await save("Account", { account_name: form.orgName.trim(), customer_type: "organization" });
      if (!res.ok) return fail("הלקוח לא נוצר", res);
      accountId = res.record.id;
    }
  }

  // ארגון, או לקוח פרטי קיים: איש קשר (אם חסר) ושיוך. ללקוח פרטי חדש זה כבר נעשה באוטומציה.
  if (!individual || reused) {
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
  const res = await save("Opportunity", { ...toOpportunityData(form, { accountId, contactId: isCurrent ? contactId : null, complete }), ...requester, ...extra });
  if (!res.ok) return fail("הפנייה לא נשמרה", res);
  for (const value_id of form.valueIds || []) {
    const link = await save("OpportunityValue", { opportunity_id: res.record.id, value_id });
    if (!link.ok) return { ok: true, opportunityId: res.record.id, accountId, warning: "חלק מהערכים לא נשמרו" };
  }
  return { ok: true, opportunityId: res.record.id, accountId };
}