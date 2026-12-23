// ── כלי פיתוח: דוח צל. תוויות לתצוגה, וייצוא JSON בלי פרטים אישיים. ──

export const FIELD_LABELS = { full_name: "שם", email: "מייל", phone: "טלפון", lecturer_stage: "שלב" };

export const MATCH_LABELS = {
  link: "לפי עמודת base44",
  monday_id: "לפי מזהה Monday",
  email: "לפי מייל",
  phone: "לפי טלפון",
  name: "לפי שם",
};

export const ACTION_LABELS = {
  link: "יקושר",
  relink: "יקושר מחדש (היה מקושר לעותק הקודם)",
  update_monday: "יתעדכן ב-Monday לפי Base44",
  fill_base44: "יושלם ב-Base44 מ-Monday",
  create_base44: "ייווצר ב-Base44",
  reject_create: "לא ייווצר ב-Base44",
  create_monday: "ייווצר ב-Monday",
  none: "ללא שינוי",
};

export const PROBLEM_LABELS = {
  empty_name: "לפריט אין שם",
  invalid_email: "המייל ב-Monday לא תקין, ולכן לא נקרא",
  invalid_phone: "הטלפון ב-Monday לא תקין, ולכן לא נקרא",
  deactivated_label: "התווית מושבתת, ולכן נקראת כריקה",
  unknown_label: "לתווית אין מיפוי ל-Base44",
  link_missing_record: "עמודת base44 מצביעה על רשומה שלא קיימת",
  duplicate_match: "כמה פריטים ב-Monday מתאימים לאותה רשומה, ולכן אף אחד לא קושר",
  missing_required: "חסרים שדות חובה",
  weak_match: "ההתאמה לפי שם או טלפון, אבל המייל שונה. כדאי לבדוק שזה אותו אדם",
  previous_copy: "מקושר היום לפריט בעותק הקודם",
};

export const problemText = (p) =>
  p.code === "missing_required" && p.fields?.length
    ? `${PROBLEM_LABELS.missing_required}: ${p.fields.map((f) => FIELD_LABELS[f] || f).join(", ")}`
    : PROBLEM_LABELS[p.code] || p.code;

// ה-JSON להורדה: מזהים, שמות שדות, פעולות וקודי בעיה בלבד. בלי שמות, מיילים, טלפונים ושמות קבוצות.
export function exportableReport(report) {
  return {
    readAt: report.readAt,
    board: report.board,
    truncated: report.truncated,
    summary: report.summary,
    rows: report.rows.map((r) => ({
      kind: r.kind,
      mondayItemId: r.mondayItemId,
      base44Id: r.base44Id,
      match: r.match,
      actions: r.actions,
      fields: r.fields.map((f) => ({ field: f.field, action: f.action, ...(f.defaulted ? { defaulted: true } : {}) })),
      problems: r.problems.map((p) => ({ code: p.code, ...(p.field ? { field: p.field } : {}), ...(p.fields ? { fields: p.fields } : {}) })),
    })),
  };
}
