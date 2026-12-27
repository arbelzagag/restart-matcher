import { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// פנייה חדשה: זיהוי לקוח קיים לפי שם, ואיש קשר קיים לפי טלפון.
// ארגון — לפי שם הארגון. לקוח פרטי — לפי שם הפונה, מתוך הלקוחות הפרטיים.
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

  const individual = form.customerType === "individual";
  const query = individual ? form.contactName : form.orgName;
  const accountMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return accounts
      .filter((a) => !individual || a.customer_type === "individual")
      .filter((a) => (a.account_name || "").toLowerCase().includes(q)).slice(0, 6);
  }, [query, individual, accounts]);

  const contactOf = (account) => contacts.find((c) => c.id === account?.primary_contact_id) || null;

  const phoneMatch = useMemo(() => {
    const d = form.phone.replace(/\D/g, "");
    if (d.length < 9) return null;
    return contacts.find((c) => c.phone && c.phone.replace(/\D/g, "").endsWith(d.slice(-9))) || null;
  }, [form.phone, contacts]);

  return { accountMatches, phoneMatch, contactOf, query };
}