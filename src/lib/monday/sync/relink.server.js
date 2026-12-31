// ── השלמת קישורים שחסרו (31.12, פנייה 1195). רק מהשרת. ──
// פריט שהקישור שלו לא נכתב, כי לרשומה המקושרת עוד לא היה פריט (למשל פנייה של לקוח שנראה כפול), נשאר "שגיאת סנכרון".
// כשנוצר או נמצא פריט בבורד key — הפריטים שחיכו לו בבורדים האחרים מסונכרנים שוב מיד, במקום לחכות לניסיון הבא (עד שעה).
import { MONDAY_AUTO } from "@/lib/monday/sync/config";
import { openItemStore } from "@/lib/monday/sync/items.server";
import { SYNC_SPECS, syncRecords } from "@/lib/monday/sync/run.server";
import { waitsForBoard } from "@/lib/monday/sync/unsent";

// אילו בורדים כל בורד מקשר אליהם, מעמודות הקישור שהסנכרון כותב.
export const linksOf = (key) => SYNC_SPECS[key].fields.filter((f) => f.type === "board_relation" && f.relationBoard && f.push !== false).map((f) => f.relationBoard);

// מחזיר Map(בורד ← Set של הרשומות שהבעיה שלהן נפתרה). כשל כאן לא מפיל את הסנכרון שקרא לו: הבעיה נשארת רשומה ומנוסה שוב.
export async function relinkAfter(service, key, { max = 20 } = {}) {
  const healed = new Map();
  for (const other of MONDAY_AUTO.order) {
    if (other === key || !linksOf(other).includes(key)) continue;
    try {
      const store = await openItemStore(service, other);
      const ids = [...store.byItem.values()].filter((r) => waitsForBoard(r.last_error, key)).slice(0, max).map((r) => String(r.record_id));
      if (!ids.length) continue;
      const { records } = await syncRecords(service, other, ids, { creates: false });
      const ok = records.filter((r) => ["synced", "unchanged"].includes(r.status) && !r.unsent).map((r) => r.recordId);
      if (ok.length) healed.set(other, new Set(ok));
    } catch {
      /* הבורד השני סגור או לא זמין */
    }
  }
  return healed;
}
