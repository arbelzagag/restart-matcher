// ── שיוך אנשי קשר ללקוחות (ContactAccount), לבורד הלקוחות ולבורד אנשי הקשר. טהור: לא קורא ולא כותב. ──
// רק שיוך עכשווי (current) נחשב. לאיש קשר יש לקוח עכשווי אחד לכל היותר (כלל ב-Base44); אם בכל זאת יש כמה — האחרון ששויך.

const order = (a, b) => String(a.created_date || "").localeCompare(String(b.created_date || "")) || String(a.id || "").localeCompare(String(b.id || ""));

// links ← { accountOfContact: איש קשר ← לקוח, contactsOfAccount: לקוח ← אנשי קשר לפי סדר השיוך }.
export function contactLinkIndex(links) {
  const current = (links || []).filter((l) => l.contact_account_status === "current" && l.contact_id && l.account_id).sort(order);
  const accountOfContact = new Map();
  const contactsOfAccount = new Map();
  for (const l of current) {
    const c = String(l.contact_id);
    const a = String(l.account_id);
    accountOfContact.set(c, a);
    if (!contactsOfAccount.has(a)) contactsOfAccount.set(a, []);
    if (!contactsOfAccount.get(a).includes(c)) contactsOfAccount.get(a).push(c);
  }
  return { accountOfContact, contactsOfAccount };
}

// איש הקשר המועדף של לקוח (הוחלט 25.12). נגזר בכל קריאה, ולא נשמר ב-Base44:
// איש הקשר הראשי (primary_contact_id), כמו עד עכשיו; אין — איש הקשר העכשווי הפעיל הראשון ששויך; אין — העכשווי הראשון ששויך.
// ctx.contacts: מזהה ← איש קשר. ctx.contactsOfAccount: מ-contactLinkIndex. בלעדיו — רק איש הקשר הראשי.
export function preferredContactOf(a, ctx) {
  const contacts = ctx?.contacts;
  if (!a || !contacts) return null;
  const primary = a.primary_contact_id ? contacts.get(String(a.primary_contact_id)) : null;
  if (primary) return primary;
  const list = (ctx.contactsOfAccount?.get(String(a.id)) || []).map((id) => contacts.get(id)).filter(Boolean);
  return list.find((c) => c.contact_status !== "inactive") || list[0] || null;
}
