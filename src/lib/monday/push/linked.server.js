// ── עמודת קישור לבורד אחר (למשל הלקוח של פנייה): מזהה רשומה ב-Base44 ← הפריט בבורד השני שעמודת base44 שלו מצביעה עליה. ──
// משותף לדחיפה (חלק 2) ולסנכרון השוטף (חלק 4). קריאה בלבד, רק של עמודת base44. רשומה ששני פריטים מצביעים עליה ← null.
import { listShadowItems } from "@/lib/monday/client.server";
import { pushTarget } from "@/lib/monday/push/config";
import { recordIdFromLink } from "@/lib/monday/shadow/values";

export async function readLinkedItems(spec, fields) {
  const keys = [...new Set(fields.filter((f) => f.type === "board_relation" && f.relationBoard && f.push !== false).map((f) => f.relationBoard))];
  const out = {};
  for (const key of keys) {
    const other = pushTarget(key);
    if (!other) continue;
    const { items, truncated } = await listShadowItems(other.boardId, [other.linkColumn]);
    if (truncated) continue;
    const map = new Map();
    for (const item of items) {
      const id = recordIdFromLink((item.column_values || []).find((c) => c.id === other.linkColumn), other.route);
      if (id) map.set(id, map.has(id) ? null : String(item.id));
    }
    out[key] = map;
  }
  return out;
}

