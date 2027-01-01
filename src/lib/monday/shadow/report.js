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
  name_date: "לפי שם ותאריך",
  email_name: "לפי מייל איש הקשר ושם",
  account_date: "לפי לקוח ותאריך",
  requester_email: "לפי מייל איש הקשר",
  lecturer_date: "לפי מרצה ותאריך",
  inquiry_number: "לפי מספר הפנייה",
};

export const ACTION_LABELS = {
  link: "יקושר",
  relink: "יקושר מחדש (היה מקושר לעותק הקודם)",
  update_monday: "יתעדכן ב-Monday לפי Base44",
  fill_base44: "יושלם ב-Base44 מ-Monday",
  fill_once: "יושלם ב-Base44 מ-Monday, פעם אחת בקישור הראשון",
  clear_monday: "יימחק ב-Monday (ב-Base44 ריק, ו-Base44 קובע)",
  create_base44: "ייווצר ב-Base44",
  reject_create: "לא ייווצר ב-Base44",
  create_monday: "ייווצר ב-Monday",
  hold_create: "לא ייווצר ב-Monday עד שהכפילות תתברר",
  undecided: "עוד לא הוחלט איך מסנכרנים",
  none: "ללא שינוי",
  // בורדים של Monday ובורד שבצד (linked.js)
  monday_board: "הבורד של Monday: הסנכרון לא כותב בו",
  aside: "בצד בשלב הראשון (החלטה 8): הסנכרון לא נוגע",
  monday_owned: "של Monday, ללא שינוי",
  via_link: "ישתנה במראה, כשבורד המקור יתעדכן לפי Base44",
  mirror_broken: "המראה שבור, ולכן לא יתעדכן",
  info: "שונה (לבדיקה בלבד)",
  unresolved: "אין השוואה: הקישור לא הותאם ל-Base44",
};

export const PROBLEM_LABELS = {
  empty_name: "לפריט אין שם",
  invalid_email: "המייל ב-Monday לא תקין, ולכן לא נקרא",
  email_text_mismatch: "טקסט התצוגה של המייל ב-Monday שונה מהכתובת עצמה. נקראת הכתובת",
  invalid_phone: "הטלפון ב-Monday לא תקין, ולכן לא נקרא",
  invalid_number: "המספר ב-Monday לא תקין, ולכן לא נקרא",
  deactivated_label: "התווית מושבתת, ולכן נקראת כריקה",
  unknown_label: "לתווית אין מיפוי ל-Base44",
  value_no_label: "ערך ב-Base44 בלי תווית פעילה באותו שם ב-Monday, ולכן לא ייכתב",
  link_missing_record: "עמודת base44 מצביעה על רשומה שלא קיימת",
  duplicate_match: "כמה פריטים ב-Monday מתאימים לאותה רשומה, ולכן אף אחד לא קושר",
  duplicate_of_linked: "מתאים לרשומה שכבר מקושרת לפריט אחר (כנראה העתק), ולכן לא קושר ולא נפתחת רשומה חדשה",
  duplicate_record: "נראית כפולה של רשומה שכבר יש לה פריט (אותו שם או מזהה), ולכן לא נוצר פריט. מאחדים ב-Base44, או מקשרים ידנית",
  missing_required: "חסרים שדות חובה",
  needs_confirmation: "התאמה לא ודאית: הסנכרון רק מציע לקשר, ומישהו צריך לאשר",
  status_needs_base44: "הסטטוס תלוי בלוגיקה של Base44, ולכן לא נפתחת ממנו רשומה",
  status_not_pre_assignment: "נפתחת פנייה רק מפריט בסטטוס \"ממתין\"",
  contact_needs_base44: "איש קשר נפתח רק ב-Base44 (עם השיוך ללקוח), ולכן לא נפתחת ממנו רשומה",
  previous_copy: "מקושר היום לפריט שלא נמצא בבורד הזה (עותק קודם, או פריט בבורד אחר)",
  ambiguous_match: "מתאים לכמה רשומות ב-Base44 (כנראה כפילות), ולכן לא קושר ולא נפתחת רשומה חדשה",
  ambiguous_record: "אחת מכמה רשומות שמתאימות לאותו פריט ב-Monday (כנראה כפילות), ולכן לא נוצר לה פריט",
  // בורדים של Monday ובורד שבצד (linked.js)
  no_link: "אין פריט מקושר",
  many_links: "מקושרים כמה פריטים, וצפוי אחד",
  link_unmatched: "הפריט המקושר לא הותאם לרשומה ב-Base44",
  link_needs_confirmation: "הפריט המקושר הותאם ל-Base44 רק כהצעה, שמישהו צריך לאשר",
  link_conflict: "הפריט המקושר הוא אחד מכמה פריטים שמתאימים לאותה רשומה ב-Base44, ולכן לא קושר",
  label_no_lecturer: "אין ב-Base44 מרצה בשם הזה",
  label_many_lecturers: "יש ב-Base44 כמה מרצים בשם הזה",
  feedback_no_lecture: "לא נמצאה ב-Base44 הרצאה לפי המרצה והתאריך, או לפי שם המוסד והתאריך",
  feedback_many_lectures: "נמצאו ב-Base44 כמה הרצאות מתאימות, ולכן אין הצעה",
};

export const problemText = (p) => {
  if (p.code === "missing_required" && p.fields?.length) return `${PROBLEM_LABELS.missing_required}: ${p.fields.map((f) => FIELD_LABELS[f] || f).join(", ")}`;
  if (p.code === "ambiguous_match" && p.ids?.length) return `${PROBLEM_LABELS.ambiguous_match} (${p.ids.length} רשומות, ${MATCH_LABELS[p.by] || p.by})`;
  if (p.code === "value_no_label" && p.names?.length) return `${PROBLEM_LABELS.value_no_label}: ${p.names.join(", ")}`;
  return PROBLEM_LABELS[p.code] || p.code;
};

// ה-JSON להורדה: מזהים, שמות שדות, פעולות וקודי בעיה בלבד. בלי שמות, מיילים, טלפונים ושמות קבוצות.
export function exportableReport(report) {
  return {
    readAt: report.readAt,
    board: report.board,
    ...(report.mode ? { mode: report.mode } : {}),
    truncated: report.truncated,
    summary: report.summary,
    checks: (report.checks || []).map((c) => ({ code: c.code })),
    rows: report.rows.map((r) => ({
      kind: r.kind,
      mondayItemId: r.mondayItemId,
      base44Id: r.base44Id ?? null,
      match: r.match ?? null,
      ...(r.links ? { links: r.links.map((l) => ({ key: l.key, mondayItemId: l.mondayItemId, base44Id: l.base44Id, match: l.match, ...(l.confirm ? { confirm: true } : {}) })) } : {}),
      ...(r.confirm ? { confirm: true } : {}),
      actions: r.actions,
      fields: r.fields.map((f) => ({ field: f.field, action: f.action, ...(f.mondayDefault ? { mondayDefault: true } : {}) })),
      problems: r.problems.map((p) => ({ code: p.code, ...(p.field ? { field: p.field } : {}), ...(p.fields ? { fields: p.fields } : {}), ...(p.ids ? { ids: p.ids } : {}), ...(p.mondayItemId ? { mondayItemId: p.mondayItemId } : {}), ...(p.mondayBoardId ? { mondayBoardId: p.mondayBoardId } : {}) })),
    })),
  };
}
