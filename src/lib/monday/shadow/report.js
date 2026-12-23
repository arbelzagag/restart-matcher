// ── כלי פיתוח: דוח צל. תוויות לתצוגה, וייצוא JSON בלי פרטים אישיים. ──

// שמות שדות לתצוגה, כשהשורה לא מביאה שם משלה (למשל בשדות חובה חסרים).
export const FIELD_LABELS = {
  full_name: "שם",
  email: "מייל",
  phone: "טלפון",
  lecturer_stage: "שלב",
  opportunity_title: "שם",
  account_name: "שם",
  requester_name: "שם איש קשר",
  requester_phone: "טלפון איש קשר",
  requester_email: "מייל איש קשר",
  account_category: "סוג גוף",
  account: "לקוח מקושר",
};

export const MATCH_LABELS = {
  link: "לפי עמודת base44",
  monday_id: "לפי מזהה Monday",
  email: "לפי מייל",
  phone: "לפי טלפון",
  name: "לפי שם",
  registration: "לפי ח.פ",
  title_date: "לפי שם ותאריך",
  account_date: "לפי לקוח ותאריך",
  requester_email: "לפי מייל איש הקשר",
};

export const ACTION_LABELS = {
  link: "יקושר",
  relink: "יקושר מחדש (היה מקושר לעותק הקודם)",
  update_monday: "יתעדכן ב-Monday לפי Base44",
  fill_base44: "יושלם ב-Base44 מ-Monday",
  clear_monday: "יימחק ב-Monday (ב-Base44 ריק, ו-Base44 קובע)",
  create_base44: "ייווצר ב-Base44",
  reject_create: "לא ייווצר ב-Base44",
  create_monday: "ייווצר ב-Monday",
  undecided: "עוד לא הוחלט איך מסנכרנים",
  none: "ללא שינוי",
};

export const PROBLEM_LABELS = {
  empty_name: "לפריט אין שם",
  invalid_email: "המייל ב-Monday לא תקין, ולכן לא נקרא",
  email_text_mismatch: "טקסט התצוגה של המייל ב-Monday שונה מהכתובת עצמה. נקראת הכתובת",
  invalid_phone: "הטלפון ב-Monday לא תקין, ולכן לא נקרא",
  invalid_number: "המספר ב-Monday לא תקין, ולכן לא נקרא",
  deactivated_label: "התווית מושבתת, ולכן נקראת כריקה",
  unknown_label: "לתווית אין מיפוי ל-Base44",
  value_without_label: "ערך ב-Base44 בלי מזהה תווית ב-Monday, ולכן לא נכתב",
  link_missing_record: "עמודת base44 מצביעה על רשומה שלא קיימת",
  duplicate_match: "כמה פריטים ב-Monday מתאימים לאותה רשומה, ולכן אף אחד לא קושר",
  missing_required: "חסרים שדות חובה",
  needs_confirmation: "התאמה לא ודאית: הסנכרון רק מציע לקשר, ומישהו צריך לאשר",
  status_needs_base44: "הסטטוס תלוי בלוגיקה של Base44, ולכן לא נפתחת ממנו רשומה",
  status_not_pre_assignment: "נפתחת פנייה רק מפריט בסטטוס \"ממתין\"",
  previous_copy: "מקושר היום לפריט שלא נמצא בבורד הזה (עותק קודם, או פריט בבורד אחר)",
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
    checks: (report.checks || []).map((c) => ({ code: c.code })),
    rows: report.rows.map((r) => ({
      kind: r.kind,
      mondayItemId: r.mondayItemId,
      base44Id: r.base44Id,
      match: r.match,
      ...(r.confirm ? { confirm: true } : {}),
      actions: r.actions,
      fields: r.fields.map((f) => ({ field: f.field, action: f.action, ...(f.mondayDefault ? { mondayDefault: true } : {}) })),
      problems: r.problems.map((p) => ({ code: p.code, ...(p.field ? { field: p.field } : {}), ...(p.fields ? { fields: p.fields } : {}) })),
    })),
  };
}
