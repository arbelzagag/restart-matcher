// שורה ממאנדי שלא נכנסה למערכת — הפרטים שמוצגים למנהל כדי למצוא אותה ולתקן.
// משותף לשרת (בניית הרשומה) ולדפדפן (התצוגה). בלי קריאות רשת.
import { LECTURERS_BOARD_ID, SALES_BOARD_ID, mondayItemUrl } from "@/lib/monday/boards";

export const BOARD_LABELS = { sales: "מכירת הרצאות", lecturers: "מרצים" };

// שדות קישור: מה חסר, במילים.
export const LINK_LABELS = {
  account_id: "הארגון (הלקוח)",
  requester_contact_id: "איש הקשר",
  requested_lecturer_id: "המרצה המבוקש",
  assigned_lecturer_id: "המרצה המשובץ",
  user_id: "המשתמש של המרצה",
};
const BROKEN_LINK = "הרשומה המקושרת לא קיימת";

// errors: { field: message } מ-saveRecord. record: הרשומה אצלנו (אם יש).
export function stuckEntry({ board, item, record = null, errors = null, message = "" }) {
  const [field, fieldMessage] = Object.entries(errors || {})[0] || [];
  const text = fieldMessage || message || "השמירה נכשלה";
  const entry = {
    board,
    name: String(item?.name || record?.full_name || record?.opportunity_title || "").trim(),
    itemId: item?.id ? String(item.id) : null,
    recordId: record?.id || null,
    field: field || null,
    message: text,
  };
  if (board === "sales" && record) {
    Object.assign(entry, { date: record.requested_date || "", contact: record.requester_name || "", topic: record.requested_topic || "" });
  }
  return entry;
}

// מה לא בסדר, במשפט אחד.
export function problemText(p) {
  if (p.field && LINK_LABELS[p.field] && p.message === BROKEN_LINK) return `${LINK_LABELS[p.field]} שמקושר לרשומה נמחק מהמערכת`;
  return p.message;
}

export const boardIdOf = (p) => (p.board === "lecturers" ? LECTURERS_BOARD_ID : SALES_BOARD_ID);
export const mondayLinkOf = (p) => (p.itemId ? mondayItemUrl(boardIdOf(p), p.itemId) : "");
export const recordLinkOf = (p) => (p.recordId ? (p.board === "lecturers" ? `/lecturers/${p.recordId}` : `/inquiries/${p.recordId}`) : "");

// שורה קצרה לטוסט: בורד · שם · מה חסר.
export function problemLine(p) {
  const who = p.board === "sales" ? `ארגון ${p.name}` : `מרצה ${p.name}`;
  return `${BOARD_LABELS[p.board] || ""} · ${who}: ${problemText(p)}`;
}
