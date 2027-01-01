// פנייה שבמאנדי בחרו לה מרצה אחר מזה שבמערכת. משותף לשרת (בניית הרשומה) ולדפדפן (התצוגה). בלי קריאות רשת.
import { SALES_BOARD_ID, mondayItemUrl } from "@/lib/monday/boards";

// diff — מ-lecturerMismatchOf. mondayNames — שמות המרצים במאנדי (אחרי השלמה מבורד המרצים לפי מזהה).
export function mismatchEntry({ item, opp, diff, mondayNames = diff.mondayNames }) {
  return {
    recordId: opp.id,
    itemId: String(item.id),
    name: String(item.name || opp.opportunity_title || "").trim(),
    date: opp.requested_date || "",
    mondayNames,
    systemName: diff.systemName,
    role: diff.role,
  };
}

export const mismatchTitle = (n) => (n === 1 ? "בפנייה אחת נבחר במאנדי מרצה אחר" : `ב-${n} פניות נבחר במאנדי מרצה אחר`);

// מה כתוב במערכת, במילים.
export function systemSide(m) {
  if (m.role === "assigned") return `במערכת משובץ: ${m.systemName}`;
  if (m.role === "requested") return `במערכת עוד לא שובץ מרצה (הלקוח ביקש את ${m.systemName})`;
  if (m.role === "deleted") return "במערכת: המרצה שהיה מקושר נמחק מהמערכת";
  return "במערכת עוד לא שובץ מרצה";
}
export const mondaySide = (m) => `במאנדי: ${m.mondayNames.length ? m.mondayNames.join(", ") : "מרצה אחר"}`;

export const mismatchMondayLink = (m) => mondayItemUrl(SALES_BOARD_ID, m.itemId);
export const mismatchRecordLink = (m) => `/inquiries/${m.recordId}`;
