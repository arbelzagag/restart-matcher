// ── עמודות התוויות שהסנכרון כותב ל-Monday. ──
// נתונים בלבד, בלי לוגיקה: איזו עמודה, מאיזה סוג, ומאיפה מגיעים השמות ב-Base44.
// הלוגיקה (labels.js) מקבלת הגדרה כזו כפרמטר. כך אפשר בהמשך להחזיק את ההגדרות במקום אחר
// (למשל פאנל שליטה) בלי לשנות את הלוגיקה.
// הכתיבה היא לפי שם התווית ולא לפי מזהה (החלטה במסמך). מזהה התווית ב-Base44 (Value.monday_label_id) לא משמש.
export const LABEL_COLUMNS = {
  sales_values: {
    board: "sales",
    column: "dropdown_mm4dpygd",
    title: "ערכים",
    type: "dropdown",
    // השמות של פנייה: OpportunityValue מקשר בין הפנייה (opportunity_id) לערך (value_id), ושם הערך ב-Value.value_name.
    base44: { entity: "Value", nameField: "value_name", link: { entity: "OpportunityValue", recordField: "opportunity_id", valueField: "value_id" } },
  },
};
