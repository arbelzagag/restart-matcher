// ── "פתיחה ב-Monday" בעמוד רשומה (פנייה, לקוח, מרצה): הפריט המקושר בכל בורד שהרשומה מסונכרנת אליו. ──
// המקור: זיכרון הסנכרון (MondaySyncItem, ולזוגות ישנים — הזיכרון הקודם). בלי קריאה ל-Monday בפתיחת התפריט.
// הבורד: זה שבהגדרות הדחיפה (היום test_sync). כשהבורדים יוחלפו בהגדרות — הקישורים יובילו לבורדים החדשים.
// לכל בורד גם מצב הסנכרון של הרשומה (syncedAt, syncError) — לאייקון "דורש תשומת לב" בפנייה (28.12).
// אין פריט (עוד לא סונכרן, או פנייה שעוד אין לה הרצאה בבורד ההרצאות) — url ריק, והתפריט מציג "לא מקושר ב-Monday".
// איש הקשר (27.12): בפנייה ובלקוח — גם הפריט של איש הקשר בבורד אנשי הקשר. רק כשהבורד פתוח (contacts-board).
//   איזה איש קשר — לפי contactKey של בורד הרשומה בהגדרות הסנכרון: בפנייה המבקש; בלקוח איש הקשר המועדף (כמו בסנכרון).
import { SYNC_RECORD_AFTER, SYNC_RECORD_BOARDS, syncTarget } from "@/lib/monday/sync/config";
import { pushTarget } from "@/lib/monday/push/config";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { submittedFeedback } from "@/lib/monday/sync/related.server";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";
import { MONDAY_BOARD_NAMES } from "@/lib/monday/board-names";
import { contactLinkIndex, preferredContactOf } from "@/lib/monday/shadow/contact-links";

export const MONDAY_BOARD_LABELS = MONDAY_BOARD_NAMES;

const ITEM_ID = /^\d{1,20}$/;
const CONTACTS_KEY = "contacts";
const MAX_CONTACTS = 20;
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const newer = (a, b) => (String(a.synced_at || "") >= String(b.synced_at || "") ? a : b);

// הרשומה בבורד אחד, מזיכרון הסנכרון: הפריט (השורה העדכנית; בלעדיה — הזיכרון הקודם), מתי סונכרנה לאחרונה,
// ושגיאה פתוחה אם יש (בשורה של הפריט, או בשורה בלי פריט — יצירה שנכשלה). לסימן "דורש תשומת לב" בפנייה.
async function syncInfoOf(service, key, id) {
  const store = await openItemStore(service, key, { recordIds: [id] });
  const rows = [...store.byItem.values()].filter((r) => String(r.record_id) === id && ITEM_ID.test(String(r.item_id || "")));
  const row = rows.length ? rows.reduce(newer) : null;
  let item = row ? String(row.item_id) : null;
  if (!item && store.legacy?.available) {
    for (const [i, v] of store.legacy.memory) {
      if (String(v?.r) === id && ITEM_ID.test(String(i))) {
        item = String(i);
        break;
      }
    }
  }
  const bad = [row, store.byRecord.get(id)].filter((r) => r?.last_error).sort((a, b) => (String(a.error_at || "") < String(b.error_at || "") ? 1 : -1))[0];
  // syncError ולא error: error בשורת הקישור כבר מסמן "הקישור לא נטען".
  return { item, syncedAt: row?.synced_at || null, syncError: bad ? String(bad.last_error).slice(0, 300) : null, syncErrorAt: bad?.error_at || null };
}

const boardOn = (key) => syncTarget(key)?.enabled !== false && Boolean(pushTarget(key)?.enabled);
// הקישור לפריט (או null), ולצידו מצב הסנכרון של הרשומה בבורד.
const linkOf = async (service, key, id) => {
  const { item, ...status } = await syncInfoOf(service, key, String(id));
  return { url: item ? mondayItemUrl(pushTarget(key).boardId, item) : null, ...status };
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
    return { key: CONTACTS_KEY, label, name: contact.full_name || "", ...(await linkOf(service, CONTACTS_KEY, contact.id)) };
  } catch {
    return { key: CONTACTS_KEY, label, url: null, error: true };
  }
}

// המשוב של הפנייה (31.12): שורה רק כשהלקוח מילא משוב. מחזיר רשימה, כי בלי משוב אין שורה בכלל.
async function feedbackLinks(service, id) {
  const label = MONDAY_BOARD_LABELS.feedback;
  try {
    const feedback = await submittedFeedback(service, id);
    return feedback ? [{ key: "feedback", label, ...(await linkOf(service, "feedback", feedback.id)) }] : [];
  } catch {
    return [{ key: "feedback", label, url: null, error: true }];
  }
}

// [{ key, label, url }] לכל בורד פתוח של הישות, ואחריהם איש הקשר (כשבורד אנשי הקשר פתוח). קריאה שנכשלה — url ריק ו-error.
export async function mondayLinks(service, entity, id) {
  const keys = (SYNC_RECORD_BOARDS[entity] || []).filter(boardOn);
  const withContact = boardOn(CONTACTS_KEY) && (SYNC_RECORD_BOARDS[entity] || []).some((k) => syncTarget(k)?.contactKey);
  const own = keys.map(async (key) => {
    const label = MONDAY_BOARD_LABELS[key] || key;
    try {
      return { key, label, ...(await linkOf(service, key, id)) };
    } catch {
      return { key, label, url: null, error: true };
    }
  });
  const withFeedback = (SYNC_RECORD_AFTER[entity] || []).includes("feedback") && boardOn("feedback");
  const [links, feedback] = await Promise.all([
    Promise.all(withContact ? [...own, contactLink(service, entity, String(id))] : own),
    withFeedback ? feedbackLinks(service, id) : [],
  ]);
  return [...links, ...feedback];
}
