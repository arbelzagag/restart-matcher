// יצירת תיק פנייה: לקוח ← איש קשר ← שיוך ← פנייה. הכל דרך שכבת השמירה הרגילה (adminSaveRecord).
import { base44 } from "@/api/base44Client";
import { adminSaveRecord } from "@/lib/data-fns";
import { toOpportunityData, formErrorsOf } from "@/lib/new-inquiry";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const save = (entity, data) => adminSaveRecord({ data: { entity, data } });
const fail = (title, res) => ({ ok: false, title, fieldErrors: formErrorsOf(res.errors) });

export async function createInquiry({ form, complete, selectedAccountId, selectedContactId, phoneMatch, extra = {} }) {
  let accountId = selectedAccountId && selectedAccountId !== "new" ? selectedAccountId : null;
  let contactId = selectedContactId === "new" ? null : selectedContactId || phoneMatch?.id || null;

  if (!accountId) {
    const res = await save("Account", { account_name: form.orgName.trim() });
    if (!res.ok) return fail("הלקוח לא נוצר", res);
    accountId = res.record.id;
  }

  if (!contactId) {
    const res = await save("Contact", { full_name: form.contactName.trim() || form.orgName.trim(), phone: form.phone.trim() || undefined, email: form.email?.trim() || undefined });
    if (!res.ok) return fail("איש הקשר לא נוצר", res);
    contactId = res.record.id;
  }

  const links = rowsOf(await base44.entities.ContactAccount.filter({ contact_id: contactId, account_id: accountId }, { limit: 10 }));
  let isCurrent = links.some((l) => l.contact_account_status === "current");
  if (!links.length) {
    let res = await save("ContactAccount", { contact_id: contactId, account_id: accountId, contact_account_status: "current" });
    if (res.ok) isCurrent = true;
    else {
      res = await save("ContactAccount", { contact_id: contactId, account_id: accountId, contact_account_status: "historical" });
      if (!res.ok) return fail("השיוך של איש הקשר ללקוח נכשל", res);
    }
  }

  const res = await save("Opportunity", { ...toOpportunityData(form, { accountId, contactId: isCurrent ? contactId : null, complete }), ...extra });
  if (!res.ok) return fail("הפנייה לא נשמרה", res);
  return { ok: true, opportunityId: res.record.id, accountId };
}