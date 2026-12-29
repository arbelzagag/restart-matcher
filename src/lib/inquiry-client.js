// פנייה חדשה מתוך כרטיס לקוח: פרטי הלקוח ואיש הקשר הראשי, מוכנים לטופס.
import { base44 } from "@/api/base44Client";
import { adminListContacts } from "@/lib/contacts-fns";

export async function loadInquiryClient(accountId) {
  const [account, res] = await Promise.all([base44.entities.Account.get(accountId), adminListContacts({ data: { accountId } })]);
  const contact = (res.contacts || []).find((c) => c.primary);
  const individual = account.customer_type === "individual";
  return {
    accountId: account.id,
    contactId: contact?.id || null,
    form: {
      customerType: account.customer_type || "",
      orgName: individual ? "" : account.account_name || "",
      contactName: contact?.name || (individual ? account.account_name : "") || "",
      phone: contact?.phone || account.phone || "",
      email: contact?.email || account.email || "",
    },
  };
}
