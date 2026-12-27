// ── "פתיחה ב-Monday" בעמוד רשומה (פנייה, לקוח, מרצה): הפריט המקושר בכל בורד שהרשומה מסונכרנת אליו. ──
// המקור: זיכרון הסנכרון (MondaySyncItem, ולזוגות ישנים — הזיכרון הקודם). בלי קריאה ל-Monday בפתיחת התפריט.
// הבורד: זה שבהגדרות הדחיפה (היום test_sync). כשהבורדים יוחלפו בהגדרות — הקישורים יובילו לבורדים החדשים.
// אין פריט (עוד לא סונכרן, או פנייה שעוד אין לה הרצאה בבורד ההרצאות) — url ריק, והתפריט מציג "לא מקושר ב-Monday".
import { SYNC_RECORD_BOARDS, syncTarget } from "@/lib/monday/sync/config";
import { pushTarget } from "@/lib/monday/push/config";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { mondayItemUrl } from "@/lib/monday/shadow/boards";

export const MONDAY_BOARD_LABELS = { sales: "מכירות", lectures: "הרצאות", customers: "לקוחות", lecturers: "מרצים", contacts: "אנשי קשר" };

const ITEM_ID = /^\d{1,20}$/;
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

// [{ key, label, url }] לכל בורד פתוח של הישות. בורד שהקריאה שלו נכשלה — url ריק ו-error.
export async function mondayLinks(service, entity, id) {
  const keys = (SYNC_RECORD_BOARDS[entity] || []).filter((k) => syncTarget(k)?.enabled !== false && pushTarget(k)?.enabled);
  return Promise.all(
    keys.map(async (key) => {
      const label = MONDAY_BOARD_LABELS[key] || key;
      try {
        const item = await itemOf(service, key, String(id));
        return { key, label, url: item ? mondayItemUrl(pushTarget(key).boardId, item) : null };
      } catch {
        return { key, label, url: null, error: true };
      }
    }),
  );
}
