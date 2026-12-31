import { useCallback, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { knownAccountId, privateByEmail, sameNameOrg } from "@/lib/known-account";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// פנייה חדשה: זיהוי ארגון קיים לפי שם, לקוח פרטי קיים לפי מייל, ואיש קשר קיים לפי טלפון.
export default function useClientMatch(form, enabled) {
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  useEffect(() => {
    if (!enabled) return;
    Promise.all([base44.entities.Account.filter({}, { limit: 500 }), base44.entities.Contact.filter({}, { limit: 500 })]).then(([a, c]) => {
      setAccounts(rowsOf(a));
      setContacts(rowsOf(c));
    });
  }, [enabled]);

  const accountMatches = useMemo(() => {
    const q = form.orgName.trim().toLowerCase();
    if (q.length < 2) return [];
    // שם זהה קודם, כדי שלא ייפול מהרשימה הקצרה.
    const same = (a) => Number((a.account_name || "").trim().toLowerCase() === q);
    return accounts.filter((a) => (a.account_name || "").toLowerCase().includes(q)).sort((a, b) => same(b) - same(a)).slice(0, 6);
  }, [form.orgName, accounts]);

  // ארגון קיים בדיוק באותו שם. הפנייה משויכת אליו אם לא נבחר אחרת — כמו בטופס הציבורי (client-match), שם נבחר הוותיק.
  // בלי זה נוצר לקוח נוסף באותו שם, והסנכרון לא יוצר לו פריט ב-Monday (פנייה 1195).
  const sameNameAccount = useMemo(() => sameNameOrg(accounts, form), [form, accounts]);

  const contactOf = useCallback((account) => contacts.find((c) => c.id === account?.primary_contact_id) || null, [contacts]);

  // לקוח פרטי קיים עם אותו מייל. גם אליו הפנייה משויכת אם לא נבחר אחרת.
  const emailAccount = useMemo(() => privateByEmail(accounts, contactOf, form), [form, accounts, contactOf]);
  const accountIdFor = (selectedId) => knownAccountId({ accounts, contactOf, form, selectedId });

  const phoneMatch = useMemo(() => {
    const d = form.phone.replace(/\D/g, "");
    if (d.length < 9) return null;
    return contacts.find((c) => c.phone && c.phone.replace(/\D/g, "").endsWith(d.slice(-9))) || null;
  }, [form.phone, contacts]);

  return { accountMatches, sameNameAccount, emailAccount, accountIdFor, phoneMatch, contactOf };
}