// ── איפה פנייה מופיעה בלוח הראשי (/dashboard). לתצוגה בדוחות בלבד. ──
// אותה לוגיקה כמו בלוח: השלב לפי boardOf (lib/board.js), ומסנן התצוגה של AdminHome.jsx.
// מסנן התצוגה מועתק מ-AdminHome.jsx (SHOWN_ORGS, SHOWN_FROM). בדיקה אוטומטית מוודאת שהערכים זהים, כדי שלא ייפרדו.
import { boardOf } from "@/lib/board";

export const BOARD_SHOWN = { orgs: ["test", "test1"], from: "2026-12-05" };

// visible: עובר את מסנן התצוגה (לקוח TEST או TEST1, או נוצרה מ-from והלאה).
// boardState: open (בעמודה פעילה), done (בעמודת "הרצאות שהתקיימו", רק אם התקיימה לאחרונה), closed, unknown.
export function boardPlace(opp, orgName, shown = BOARD_SHOWN) {
  const { boardState, stage } = boardOf(opp || {});
  const visible = shown.orgs.includes(String(orgName || "").trim().toLowerCase()) || String(opp?.created_date || "") >= shown.from;
  return { visible, boardState, stage };
}
