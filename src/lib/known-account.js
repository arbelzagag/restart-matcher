// ── פנייה חדשה (טופס המנהל): איזה לקוח קיים מתאים לטופס. טהור. ──
// ארגון: בדיוק אותו שם, והוותיק מביניהם — כמו בטופס הציבורי (client-match.server, findOrgAccount).
// לקוח פרטי: אותו מייל (החלטה, 31.12). שם או טלפון לא מזהים אדם כאן; הטופס הציבורי מזהה גם לפי טלפון.
import { isIndividual } from "@/lib/inquiry";

const keyOf = (v) => String(v || "").trim().replace(/\s+/g, " ").toLowerCase();
const same = (a, b) => !!keyOf(a) && keyOf(a) === keyOf(b);
const oldest = (list) => [...list].sort((a, b) => String(a.created_date || "").localeCompare(String(b.created_date || "")))[0] || null;

export function sameNameOrg(accounts, form) {
  if (isIndividual(form)) return null;
  return oldest((accounts || []).filter((a) => a.customer_type !== "individual" && same(a.account_name, form?.orgName)));
}

// contactOf(account) ← איש הקשר הראשי. המייל נבדק בלקוח וגם אצלו: בלקוח שהגיע מ-Monday הוא נשמר רק באיש הקשר.
export function privateByEmail(accounts, contactOf, form) {
  if (!isIndividual(form)) return null;
  return oldest((accounts || []).filter((a) => a.customer_type === "individual" && [a.email, contactOf(a)?.email].some((e) => same(e, form.email))));
}

// הלקוח הפרטי שנבחר הוא האדם שבטופס: אותו שם (של הלקוח או של איש הקשר), או אותו מייל.
export const isSamePerson = (account, contact, form) =>
  [account?.account_name, contact?.full_name].some((n) => same(n, form.contactName)) || [account?.email, contact?.email].some((e) => same(e, form.email));

// הלקוח שהפנייה תשויך אליו, או null (לקוח חדש). selectedId: מה שנבחר בטופס; "new" = "הוספה כלקוח חדש", וגובר על הכול.
export function knownAccountId({ accounts, contactOf, form, selectedId }) {
  if (selectedId === "new") return null;
  if (!isIndividual(form)) return selectedId || sameNameOrg(accounts, form)?.id || null;
  const picked = (accounts || []).find((a) => a.id === selectedId);
  // נבחר לקוח ואז הפרטים שונו לאדם אחר: המייל קובע.
  if (picked && picked.customer_type !== "organization" && isSamePerson(picked, contactOf(picked), form)) return picked.id;
  return privateByEmail(accounts, contactOf, form)?.id || selectedId || null;
}
