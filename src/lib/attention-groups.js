// ״דורש תשומת לב״ מקובץ: רמות דחיפות, ובתוך כל רמה קבוצה לכל סוג פריט.
// כך 50 פריטים נקראים כמה שורות כותרת, ורק מה שדחוף פתוח.

export const LEVELS = [
  { key: "urgent", label: "דחוף", open: true, preview: Infinity },
  { key: "today", label: "להיום", open: true, preview: 3 },
  { key: "later", label: "כשיש זמן", open: false, preview: 5 },
];

// סדר הקבוצות בתוך כל רמה, והכותרת של כל קבוצה.
export const GROUPS = {
  withdrawn: { label: "מרצה משובץ/ת לא יכול/ה להגיע", action: "לדבר עם המרצה או להחליף" },
  followup_overdue: { label: "מעקב מול הלקוח באיחור", action: "לחזור ללקוח" },
  followup_today: { label: "מעקב מול הלקוח להיום", action: "לחזור ללקוח" },
  no_price: { label: "מרצה אישר/ה, ואין מחיר", action: "לסגור מחיר" },
  changed_after_assign: { label: "מחיר או מועד השתנו אחרי שיבוץ", action: "לעדכן את המרצה" },
  lecturer_details: { label: "מרצים עדכנו פרטי קשר או בנק", action: "לפרופיל" },
  feedback_new: { label: "משוב חדש מלקוח", action: "לקרוא" },
  feedback_missing: { label: "לא נשלח טופס משוב", action: "לשלוח משוב" },
};
const GROUP_ORDER = Object.keys(GROUPS);

export const groupKeyOf = (it) => (it.kind === "followup_due" ? (it.due === "overdue" ? "followup_overdue" : "followup_today") : it.kind);

// בתוך קבוצה: מה שקרוב יותר (תאריך ההרצאה) קודם; בלי תאריך — בסוף.
const byDate = (a, b) => (a.date || "9999").localeCompare(b.date || "9999");

// מחזיר [{ ...level, count, groups: [{ key, label, action, items }] }], כולל רמות ריקות (למונים).
export function groupAttention(items) {
  return LEVELS.map((level) => {
    const mine = items.filter((it) => (it.urgency || "today") === level.key);
    const groups = GROUP_ORDER
      .map((key) => ({ key, ...GROUPS[key], items: mine.filter((it) => groupKeyOf(it) === key).sort(byDate) }))
      .filter((g) => g.items.length);
    return { ...level, count: mine.length, groups };
  });
}
