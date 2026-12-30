// יצירת תיק פנייה ידני: לקוח ← איש קשר ← שיוך ← פנייה ← ערכים. הכל דרך שכבת השמירה הרגילה (adminSaveRecord).
// לקוח פרטי: שם הלקוח = שם איש הקשר, ואיש הקשר נוצר ממנו אוטומטית. ארגון: שם הארגון + איש קשר נפרד.
import { base44 } from "@/api/base44Client";
import { adminSaveRecord } from "@/lib/data-fns";
import { toOpportunityData, formErrorsOf } from "@/lib/new-inquiry";
import { isIndividual } from "@/lib/inquiry";
import { adminCreateFromMondayItem } from "@/lib/monday-auto-fns";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const save = (entity, data) => adminSaveRecord({ data: { entity, data } });
const fail = (title, res) => ({ ok: false, title, fieldErrors: formErrorsOf(res.errors) });

// monday ({ board, itemId, origin }): פנייה שנפתחה מפריט ב-Monday ("צור באפליקציה", החלטה 18) — הפריט מקושר לפנייה.
export async function createInquiry({ form, complete, selectedAccountId, selectedContactId, phoneMatch, extra = {}, monday = null }) {
  const individual = isIndividual(form);
  const phone = form.phone.trim() || undefined;
  const email = form.email?.trim() || undefined;
  let accountId = !individual && selectedAccountId && selectedAccountId !== "new" ? selectedAccountId : null;
  let contactId = individual ? null : selectedContactId === "new" ? null : selectedContactId || phoneMatch?.id || null;
  let isCurrent = false;

  if (individual) {
    const res = await save("Account", { account_name: form.contactName.trim(), customer_type: "individual", phone, email });
    if (!res.ok) return fail("הלקוח לא נוצר", res);
    accountId = res.record.id;
    contactId = (await base44.entities.Account.get(accountId)).primary_contact_id || null;
    isCurrent = !!contactId;
  } else {
    // לקוח קיים בלי סוג לקוח (נוצר ב"לקוח חדש", מ-Monday או מייבוא): הסוג שנבחר בטופס נשמר בלקוח.
    // אחרת פתיחת הפנייה נחסמת ב"יש לבחור סוג לקוח", למרות שבטופס נבחר "ארגון / חברה" (באג 30.12).
    if (accountId) {
      const existing = await base44.entities.Account.get(accountId).catch(() => null);
      if (existing && !existing.customer_type) {
        const res = await adminSaveRecord({ data: { entity: "Account", id: accountId, data: { customer_type: "organization" } } });
        if (!res.ok) return fail("סוג הלקוח לא נשמר", res);
      }
    }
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