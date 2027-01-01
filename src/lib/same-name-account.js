// ── פנייה חדשה: ארגון קיים בדיוק באותו שם שבטופס. טהור. ──
// בטופס הציבורי הכלל כבר קיים (client-match.server, findOrgAccount): אותו שם ← אותו לקוח, והוותיק מביניהם.
// לקוח פרטי לא נבדק כאן: שם של אדם לא מזהה אותו.
import { isIndividual } from "@/lib/inquiry";

const keyOf = (v) => String(v || "").trim().replace(/\s+/g, " ").toLowerCase();

export function sameNameOrg(accounts, form) {
  const name = isIndividual(form) ? "" : keyOf(form?.orgName);
  if (!name) return null;
  const same = (accounts || []).filter((a) => a.customer_type !== "individual" && keyOf(a.account_name) === name);
  return same.sort((a, b) => String(a.created_date || "").localeCompare(String(b.created_date || "")))[0] || null;
}
