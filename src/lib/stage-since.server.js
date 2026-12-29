// ממתי הפנייה בשלב הנוכחי — נגזר מיומן הפנייה ומבקשות הזמינות, בלי שדה נוסף בפנייה.
import { boardOf, stageOf } from "@/lib/board";
import { stageByStatus } from "@/lib/stages";
import { nowIL } from "@/lib/il-time";
import { toDate } from "@/lib/treatment-history";
import { REOPENED_TEXT } from "@/lib/schema/inquiry-log.server";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
// היומן נכתב מהמועד הזה. מעבר שלב שקרה קודם לא נרשם, ולכן אפשר לומר עליו רק ״לפחות״.
const LOG_START = "2026-12-23T19:52:00";
const il = (s) => (s ? nowIL(toDate(s)) : "");
const earliest = (times) => times.filter(Boolean).map(il).sort()[0] || "";
const isMove = (l) => l.text.startsWith("עברה מ«") || l.text.startsWith(REOPENED_TEXT);

// logs — רשומות המעבר של הפנייה, מהחדשה לישנה. מחזיר { day, atLeast } או null כשאי אפשר לדעת.
export function stageSinceOf(o, logs, checks) {
  const status = stageOf(o);
  const moves = logs.filter((l) => l.text && isMove(l));
  if (moves.length) {
    // כמה מעברים יכולים להירשם באותה שנייה, לכן מחפשים בין האחרונים את זה שהגיע לשלב הנוכחי.
    const hit = moves.find((l) => l.event_at === moves[0].event_at && l.text.endsWith(`«${stageByStatus(status).label}»`));
    return hit ? { day: hit.event_at.slice(0, 10), atLeast: false } : null;
  }
  const live = checks.filter((c) => c.delivery_status !== "draft" && c.availability_request_status !== "cancelled");
  // בלי רישום: הבקשה הראשונה שנשלחה פתחה את שלב התשובות, והאישור הראשון — את שלב השיבוץ.
  const known =
    status === "ממתין לתשובות" ? earliest(live.map((c) => c.sent_at))
    : status === "מרצה נבחר" ? earliest(live.filter((c) => c.availability_request_status === "available").map((c) => c.responded_at))
    : "";
  const created = il(o.created_date);
  const at = known || (status === "חדשה" || created >= LOG_START ? created : "");
  return at ? { day: at.slice(0, 10), atLeast: false } : { day: LOG_START.slice(0, 10), atLeast: true };
}

// Map: מזהה פנייה פתוחה ← רשומות המעבר שלה. כשל בקריאת היומן לא מפיל את הלוח — פשוט אין משך (null).
export async function stageLogs(E, opps) {
  const ids = opps.filter((o) => boardOf(o).boardState === "open").map((o) => o.id);
  const out = new Map(ids.map((id) => [id, []]));
  if (!ids.length) return out;
  const logs = await E.InquiryLog.filter({ opportunity_id: { $in: ids }, kind: "stage" }, { sort: "-event_at", limit: 2000 }).then(rowsOf).catch(() => null);
  if (!logs) return new Map();
  for (const l of logs) out.get(l.opportunity_id)?.push(l);
  return out;
}
