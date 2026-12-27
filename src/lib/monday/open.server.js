// ── "פתיחה ב-Monday" בעמוד רשומה (פנייה, לקוח, מרצה): הפריט המקושר בכל בורד שהרשומה מסונכרנת אליו. ──
// המקור: זיכרון הסנכרון (MondaySyncItem, ולזוגות ישנים — הזיכרון הקודם). בלי קריאה ל-Monday בפתיחת התפריט.
// הבורד: זה שבהגדרות הדחיפה (היום test_sync). כשהבורדים יוחלפו בהגדרות — הקישורים יובילו לבורדים החדשים.
// אין פריט (עוד לא סונכרן, או פנייה שעוד אין לה הרצאה בבורד ההרצאות) — url ריק, והתפריט מציג "לא מקושר ב-Monday".
// איש הקשר (27.12): בפנייה ובלקוח — גם הפריט של איש הקשר בבורד אנשי הקשר. רק כשהבורד פתוח (contacts-board).
//   איזה איש קשר — לפי contactKey של בורד הרשומה בהגדרות הסנכרון: בפנייה המבקש; בלקוח איש הקשר המועדף (כמו בסנכרון).
import { SYNC_RECORD_BOARDS, syncTarget } from "@/lib/monday/sync/config";
import { pushTarget } from "@/lib/monday/push/config";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";
import { contactLinkIndex, preferredContactOf } from "@/lib/monday/shadow/contact-links";

export const MONDAY_BOARD_LABELS = { sales: "מכירות", lectures: "הרצאות", customers: "לקוחות", lecturers: "מרצים", contacts: "אנשי קשר" };

const ITEM_ID = /^\d{1,20}$/;
const CONTACTS_KEY = "contacts";
const MAX_CONTACTS = 20;
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const newer = (a, b) => (String(a.synced_at || "") >= String(b.synced_at || "") ? a : b);

// הפריט של הרשומה בבורד אחד: השורה העדכנית בזיכרון החדש; בלעדיה — הזיכרון הקודם. null אם אין.
async function itemOf(service, key, id) {
  const store = await openItemStore(service, key, { recordIds: [id] });
  const rows = [...store.byItem.values()].filter((r) => String(r.record_id) === id && ITEM_ID.test(String(r.item_id || "")));
  if (rows.length) return String(rows.reduce(newer).item_id);
  if (!store.legacy?.available) return null;
  for (const [item, v] of store.legacy.memory) if (String(v?.r) === id && ITEM_ID.test(String(item))) return String(item);
  return null;
}

const boardOn = (key) => syncTarget(key)?.enabled !== false && Boolean(pushTarget(key)?.enabled);
const linkOf = async (service, key, id) => {
  const item = await itemOf(service, key, String(id));
  return item ? mondayItemUrl(pushTarget(key).boardId, item) : null;
};
const contactById = (service, id) => service.entities.Contact.get(String(id)).catch(() => null);

// איש הקשר של הרשומה ({ id, full_name }), או null. contactKey "preferred_contact_id" מחושב ולא שדה:
// הראשי (primary_contact_id) אם הוא קיים; אחרת — העכשווי הפעיל הראשון ששויך (contact-links).
async function contactOf(service, entity, id) {
  const key = (SYNC_RECORD_BOARDS[entity] || []).map((k) => syncTarget(k)?.contactKey).find(Boolean);
  const record = key ? await service.entities[entity].get(id) : null;
  if (!record) return null;
  if (key !== "preferred_contact_id") return record[key] ? contactById(service, record[key]) : null;
  const links = rowsOf(await service.entities.ContactAccount.filter({ account_id: id, contact_account_status: "current" }));
  const { contactsOfAccount } = contactLinkIndex(links);
  const ids = [...new Set([record.primary_contact_id, ...(contactsOfAccount.get(String(id)) || [])].filter(Boolean).map(String))];
  const contacts = new Map();
  for (const cid of ids.slice(0, MAX_CONTACTS)) {
    const c = await contactById(service, cid);
    if (c) contacts.set(cid, c);
  }
  return preferredContactOf(record, { contacts, contactsOfAccount });
}

// הפריט של איש הקשר. name — שם איש הקשר, לתפריט. אין איש קשר ברשומה — url ריק ו-none.
async function contactLink(service, entity, id) {
  const label = "איש קשר";
  try {
    const contact = await contactOf(service, entity, id);
    if (!contact?.id) return { key: CONTACTS_KEY, label, url: null, none: true };
    return { key: CONTACTS_KEY, label, name: contact.full_name || "", url: await linkOf(service, CONTACTS_KEY, contact.id) };
  } catch {
    return { key: CONTACTS_KEY, label, url: null, error: true };
  }
}

// [{ key, label, url }] לכל בורד פתוח של הישות, ואחריהם איש הקשר (כשבורד אנשי הקשר פתוח). קריאה שנכשלה — url ריק ו-error.
export async function mondayLinks(service, entity, id) {
  const keys = (SYNC_RECORD_BOARDS[entity] || []).filter(boardOn);
  const withContact = boardOn(CONTACTS_KEY) && (SYNC_RECORD_BOARDS[entity] || []).some((k) => syncTarget(k)?.contactKey);
  const own = keys.map(async (key) => {
    const label = MONDAY_BOARD_LABELS[key] || key;
    try {
      return { key, label, url: await linkOf(service, key, id) };
    } catch {
      return { key, label, url: null, error: true };
    }
  });
  return Promise.all(withContact ? [...own, contactLink(service, entity, String(id))] : own);
}
