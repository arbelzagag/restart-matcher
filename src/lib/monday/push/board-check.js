// ── בדיקת מבנה הבורד לפני דחיפה (על מבנה שכבר נקרא; כאן אין קריאה ל-Monday). ──
// כל עמודה שהדחיפה כותבת אליה צריכה להתקיים בבורד, להיות פעילה ומהסוג שהכותב מצפה לו,
// וקבוצת הפריטים החדשים צריכה להתקיים. מספיקה בעיה אחת כדי לחסום את הכתיבה, עוד לפני השורה הראשונה.
// הבדיקה גם תופסת שדה שנדחף בלי שעמודתו ברשימת העמודות המורשות של הבורד: Monday היה דוחה אותו באמצע הכתיבה.

import { pushGroups } from "@/lib/monday/push/config";

const isArchived = (x) => x?.archived === true || x?.deleted === true;

// target: הבורד מ-push/config. spec: הגדרת השדות (shadow). board: מבנה הבורד כפי ש-Monday החזיר (columns, groups).
export function checkBoard({ target, spec, board }) {
  if (!board) return [{ kind: "board_missing" }];
  const columns = new Map((board.columns || []).map((c) => [String(c.id), c]));
  const fieldOf = new Map(spec.fields.filter((f) => f.col).map((f) => [f.col, f]));
  const problems = [];
  for (const id of target.columns) {
    if (id === "name") continue;
    const field = fieldOf.get(id);
    const isLink = id === target.linkColumn;
    const label = isLink ? "base44" : field?.label || id;
    const expected = isLink ? "link" : field?.type || null;
    const column = columns.get(id);
    if (!column) problems.push({ kind: "missing", column: id, label });
    else if (isArchived(column)) problems.push({ kind: "archived", column: id, label, title: column.title });
    else if (expected && column.type !== expected) problems.push({ kind: "wrong_type", column: id, label, title: column.title, expected, actual: column.type });
  }
  for (const f of spec.fields) {
    if (f.col && f.push !== false && !target.columns.includes(f.col)) problems.push({ kind: "not_allowed", column: f.col, label: f.label });
  }
  // מבנה בסיסי (בלי archived) — מספיק שהקבוצה קיימת. כל קבוצה שאפשר ליצור בה פריט נבדקת.
  const groups = board.groups || [];
  for (const id of target.group ? pushGroups(target) : []) {
    if (!groups.some((g) => String(g.id) === id && !isArchived(g))) problems.push({ kind: "group_missing", group: id });
  }
  return problems;
}

// בעיה ← משפט לתצוגה ולהודעת השגיאה בשרת.
export function boardProblemText(p) {
  switch (p.kind) {
    case "board_missing":
      return "הבורד לא נמצא ב-Monday";
    case "missing":
      return `העמודה "${p.label}" (${p.column}) לא קיימת בבורד`;
    case "archived":
      return `העמודה "${p.label}" (${p.column}) בארכיון`;
    case "wrong_type":
      return `העמודה "${p.label}" (${p.column}) מסוג ${p.actual}, והכותב מצפה ל-${p.expected}`;
    case "not_allowed":
      return `השדה "${p.label}" נדחף, אבל העמודה ${p.column} לא ברשימת העמודות המורשות של הבורד`;
    case "group_missing":
      return `הקבוצה ${p.group}, שבה נוצרים פריטים חדשים, לא קיימת בבורד`;
    default:
      return String(p.kind);
  }
}
