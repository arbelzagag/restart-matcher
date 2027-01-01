// ── איפה פנייה מופיעה בלוח הראשי (/dashboard). לתצוגה בדוחות בלבד. ──
// אותה לוגיקה כמו בלוח: השלב לפי boardOf (lib/board.js), ומסנן התצוגה המשותף (display-scope.js) — בלי עותק.
import { boardOf } from "@/lib/board";
import { SCOPE_ENABLED, SHOWN_ORGS, SHOWN_FROM } from "@/lib/display-scope";

export const BOARD_SHOWN = { enabled: SCOPE_ENABLED, orgs: SHOWN_ORGS, from: SHOWN_FROM };

// visible: עובר את מסנן התצוגה (לקוח TEST או TEST1, או נוצרה מ-from והלאה; כשהמסנן כבוי — הכול).
// boardState: open (בעמודה פעילה), done (בעמודת "הרצאות שהתקיימו", רק אם התקיימה לאחרונה), closed, unknown.
export function boardPlace(opp, orgName, shown = BOARD_SHOWN) {
  const { boardState, stage } = boardOf(opp || {});
  const visible = shown.enabled === false || shown.orgs.includes(String(orgName || "").trim().toLowerCase()) || String(opp?.created_date || "") >= shown.from;
  return { visible, boardState, stage };
}
