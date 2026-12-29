// ── כפתור הסנכרון בעמוד רשומה: הרשומות הקשורות בבורדים אחרים (SYNC_RECORD_RELATED). קריאה בלבד. ──
// לקוח ← אנשי הקשר שלו: השיוכים העכשוויים, והראשי. פנייה ← המבקש/ת. עד fanOutMax רשומות.
import { MONDAY_AUTO, SYNC_RECORD_RELATED } from "@/lib/monday/sync/config";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// Map(בורד ← [מזהים]), לפי הסדר שבהגדרות.
export async function relatedRecordIds(service, entity, id, config = MONDAY_AUTO) {
  const out = new Map();
  const boards = SYNC_RECORD_RELATED[entity] || [];
  if (!boards.includes("contacts")) return out;
  const one = async (name) => rowsOf(await service.entities[name].filter({ id: { $in: [String(id)] } }, { limit: 1 }))[0] || null;
  const ids = new Set();
  if (entity === "Account") {
    const account = await one("Account");
    if (account?.primary_contact_id) ids.add(String(account.primary_contact_id));
    const links = rowsOf(await service.entities.ContactAccount.filter({ account_id: String(id), contact_account_status: "current" }, { limit: config.fanOutMax }));
    for (const l of links) if (l.contact_id) ids.add(String(l.contact_id));
  } else if (entity === "Opportunity") {
    const opp = await one("Opportunity");
    if (opp?.requester_contact_id) ids.add(String(opp.requester_contact_id));
  }
  out.set("contacts", [...ids].slice(0, config.fanOutMax));
  return out;
}
