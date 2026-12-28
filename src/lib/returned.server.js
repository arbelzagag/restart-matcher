// פנייה שנסגרה והוחזרה לטיפול — נגזר מיומן הפנייה (InquiryLog, ״הפנייה נפתחה מחדש ב…״), בלי שדה נוסף בפנייה.
// מוצג רק מה שנרשם ביומן: החזרות מלפני שהיומן נוסף לא מסומנות.
import { REOPENED_TEXT } from "@/lib/schema/inquiry-log.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// Map: מזהה פנייה ← מתי הוחזרה לאחרונה (event_at, שעון ישראל). כשל בקריאת היומן לא מפיל את המסך — פשוט אין סימון.
export async function returnedMap(E, ids) {
  if (!ids.length) return new Map();
  const logs = rowsOf(
    await E.InquiryLog.filter({ opportunity_id: { $in: ids }, kind: "stage", text: { $regex: `^${REOPENED_TEXT}` } }, { sort: "-event_at", limit: 500 }).catch(() => [])
  );
  const out = new Map();
  for (const l of logs) if (!out.has(l.opportunity_id)) out.set(l.opportunity_id, l.event_at);
  return out;
}
