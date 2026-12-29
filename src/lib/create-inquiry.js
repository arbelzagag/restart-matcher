// יצירת תיק פנייה ידני: לקוח ← איש קשר ← שיוך ← פנייה ← ערכים. הכל דרך שכבת השמירה הרגילה (adminSaveRecord).
// לקוח פרטי: שם הלקוח = שם איש הקשר, ואיש הקשר נוצר ממנו אוטומטית. ארגון: שם הארגון + איש קשר נפרד.
import { base44 } from "@/api/base44Client";
import { adminSaveRecord } from "@/lib/data-fns";
import { toOpportunityData, formErrorsOf } from "@/lib/new-inquiry";
import { isIndividual } from "@/lib/inquiry";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const save = (entity, data) => adminSaveRecord({ data: { entity, data } });
const fail = (title, res) => ({ ok: false, title, fieldErrors: formErrorsOf(res.errors) });

// הלקוח שנבחר — רק אם הוא באמת הלקוח שבטופס: אותו סוג, ובלקוח פרטי גם אותו שם. אחרת נוצר לקוח חדש.
// ללקוח שנפתח בלי סוג, הסוג שנבחר בטופס נשמר בכרטיס שלו.
async function chosenAccount(id, form, contact) {
  if (!id || id === "new") return null;
  const account = await base44.entities.Account.get(id).catch(() => null);
  if (!account || (account.customer_type && account.customer_type !== form.customerType)) return null;
  if (isIndividual(form) && account.account_name.trim() !== form.contactName.trim()) return null;
  if (account.customer_type) return { ok: true, record: account };
  const res = await adminSaveRecord({ data: { entity: "Account", id, data: { customer_type: form.customerType, ...(isIndividual(form) ? contact : {}) } } });
  return res.ok ? { ok: true, record: await base44.entities.Account.get(id) } : res;
}

export async function createInquiry({ form, complete, selectedAccountId, selectedContactId, phoneMatch, extra = {} }) {
  const individual = isIndividual(form);
  const phone = form.phone.trim() || undefined;
  const email = form.email?.trim() || undefined;
  const chosen = await chosenAccount(selectedAccountId, form, { phone, email });
  if (chosen && !chosen.ok) return fail("פרטי הלקוח לא נשמרו", chosen);
  let accountId = chosen?.record.id || null;
  let contactId = individual ? null : selectedContactId === "new" ? null : selectedContactId || phoneMatch?.id || null;
  let isCurrent = false;

  if (individual && accountId) {
    // לקוח פרטי קיים — הפנייה נוספת לכרטיס שלו ולא נוצר כרטיס כפול.
    contactId = chosen.record.primary_contact_id || null;
    isCurrent = !!contactId;
  } else if (individual) {
    const res = await save("Account", { account_name: form.contactName.trim(), customer_type: "individual", phone, email });
    if (!res.ok) return fail("הלקוח לא נוצר", res);
    accountId = res.record.id;
    contactId = (await base44.entities.Account.get(accountId)).primary_contact_id || null;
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
  const res = await save("Opportunity", { ...toOpportunityData(form, { accountId, contactId: isCurrent ? contactId : null, complete }), ...requester, ...extra });
  if (!res.ok) return fail("הפנייה לא נשמרה", res);
  for (const value_id of form.valueIds || []) {
    const link = await save("OpportunityValue", { opportunity_id: res.record.id, value_id });
    if (!link.ok) return { ok: true, opportunityId: res.record.id, accountId, warning: "חלק מהערכים לא נשמרו" };
  }
  return { ok: true, opportunityId: res.record.id, accountId };
}