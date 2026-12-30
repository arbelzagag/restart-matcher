// ── כלי פיתוח: דוח צל לבורד "מכירת הרצאות test_sync" מול הפניות ב-Base44. קריאה בלבד. ──
// הכללים מהמסמך: החלטה 3 (סטטוס ליד), 9 (הערות), 10 (מחיר), 11 (סוג גוף), 12 (כמות משתתפים), 15 (לא מנחשים).
import {
  boolField,
  dateField,
  emailField,
  enumField,
  enumLabels,
  formatField,
  locationField,
  nameField,
  numberField,
  phoneField,
  relationField,
  statusField,
  textField,
} from "@/lib/monday/shadow/columns";
import { runShadow } from "@/lib/monday/shadow/engine";
import {
  accountOf,
  categoryLabels,
  contactEmail,
  contactName,
  contactOf,
  contactPhone,
  dayOf,
  inquiryKey,
  joinKey,
  lecturerName,
  requesterEmailKey,
  salesStatusText,
} from "@/lib/monday/shadow/opportunity";
import { base44DateTime, base44Instant, blank, emailKey, nameKey, readDate, readDropdown, sameSet } from "@/lib/monday/shadow/values";
import { LABEL_COLUMNS } from "@/lib/monday/sync/label-columns";
import { labelWrite, resolveLabels } from "@/lib/monday/sync/labels";

export const SALES_COLUMNS = {
  status: "color_mm4ejcfb",
  category: "color_mm90azdf",
  followup: "date_mm4mgqee",
  notes: "long_text91jw4j1f",
  purpose: "text_mm3wa21r",
  audience: "text_mm3wt601",
  attendees: "color_mm4cczwp",
  requestedDate: "date_mm05sqtg",
  values: "dropdown_mm4dpygd",
  price: "number8ux47qea",
  location: "location_mm25dmff",
  // "כתובת (טקסט חופשי)" (הוחלט 23.12): המיקום של הפנייה כטקסט. עמודת המיקום במפה נכתבת רק כשיש קואורדינטות.
  address: "text_mmaa3wq1",
  registration: "text_mm4hd9fj",
  contactName: "text_mm82t57y",
  phone: "phone_mm4dy10j",
  email: "email_mm82b4x8",
  jobTitle: "color_mm4a4dck",
  lecturer: "board_relation_mm30jj2k",
  leadSource: "color_mm4dk8z9",
  lossReason: "single_selecthw4nvsy",
  customer: "board_relation_mm839djy",
  link: "link_mma998hp",
  volunteer: "color_mma9dpvb",
  // "מספר פניה" (26.12, עמודת Numbers): מספר הפנייה הקבוע של Base44.
  inquiry: "numeric_mmad2p92",
  // כלל 8 (אושר 28.12): עמודות חדשות, רק מ-Base44. "תאריך כניסת הליד" (קיימת) — רק ביצירת הפריט.
  closeNote: "long_text_mmafvmzk",
  format: "color_mmafpywv",
  leadDate: "date_mm403ggc",
};
export const SALES_COLUMN_IDS = Object.values(SALES_COLUMNS);
// עמודות שהתוויות שלהן נקראות מהמבנה (מושבתות, לא מוכרות, שמות תוויות ב-dropdown).
export const SALES_LABEL_COLUMNS = [
  SALES_COLUMNS.status,
  SALES_COLUMNS.category,
  SALES_COLUMNS.attendees,
  SALES_COLUMNS.values,
  SALES_COLUMNS.jobTitle,
  SALES_COLUMNS.leadSource,
  SALES_COLUMNS.lossReason,
  SALES_COLUMNS.volunteer,
  SALES_COLUMNS.format,
];

// החלטה 3: "סטטוס ליד" ← התוויות שמתאימות לשלב ב-Base44. הראשונה נכתבת ב-Monday.
const BY_SALES = {
  new: ["ליד חדש"],
  in_review: ["בירור והתאמה", "ממתין לפרטים מהלקוח"],
  proposal: ["החלטת לקוח"],
  closing: ["תיאומים וסגירה"],
  did_not_happen: ["נסגר הפסד"],
  future_opportunity: ["קשרים והזדמנות בעתיד"],
};
export function salesLabels(o) {
  if (o.sales_status !== "approved") return BY_SALES[o.sales_status] || [];
  if (["assigned", "completed"].includes(o.operational_status)) return ["נסגר ניצחון"];
  if (["cancelled", "not_held"].includes(o.operational_status)) return ["נסגר הפסד"];
  return ["תיאומים וסגירה"];
}
export const SALES_STATUS_LABELS = new Set([...Object.values(BY_SALES).flat(), "נסגר ניצחון"]);

const C = SALES_COLUMNS;
// שמות שהפריט ב-Monday יכול לשאת: שם הפנייה או שם הלקוח.
const namesOf = (o, ctx) => [o.opportunity_title, accountOf(o, ctx)?.account_name].filter((n) => !blank(n));
const dateOnly = (v) => (v?.value ? { ...v, value: dayOf(v.value) } : v);
// קואורדינטות נשמרות רק כשהכתובת נבחרת מהרשימה (טופס הפנייה). ריק הוא לא 0.
const hasCoords = (o) => [o.requested_location_lat, o.requested_location_lng].every((v) => !blank(v) && Number.isFinite(Number(v)));

// "ערכים": מושווים ונכתבים לפי שם התווית, ולא לפי מזהה (המסמך). הכתיבה עצמה ב-sync/labels.js, לפי ההגדרה ב-sync/label-columns.js.
// ctx.valuesByOpp: מזהה פנייה ← שמות הערכים שלה ב-Base44.
const VALUES = LABEL_COLUMNS.sales_values;
const valuesField = {
  field: "values",
  label: "ערכים",
  col: C.values,
  type: "dropdown",
  // החלטה 6: Base44 קובע. עריכה ב-Monday מוחזרת.
  direction: "to_monday",
  read: (m, ctx) => {
    const d = readDropdown(m.cols[C.values], ctx.labels?.get(C.values)?.names);
    return { value: d.labels.length ? d.labels : null, shown: d.shown, ids: d.ids };
  },
  base44: (o, ctx) => {
    const names = (ctx.valuesByOpp?.get(String(o.id)) || []).map(nameKey).filter(Boolean);
    const shown = names.join(", ") || null;
    const labels = ctx.labels?.get(C.values);
    if (!labels) return { value: names.length ? names : null, shown };
    // מה ייכתב בפועל: ערך בלי תווית פעילה באותו שם לא נכתב, ומסומן.
    const w = labelWrite(VALUES, names, labels);
    const skipped = [...w.missing, ...w.inactive];
    const problems = skipped.length ? [{ code: "value_no_label", names: skipped }] : [];
    return { value: names.length ? names : null, shown, write: w.names.join(", ") || null, problems };
  },
  same: (a, b) => (blank(a) && blank(b)) || sameSet(a, b),
  // בדחיפה: כל השמות. אם לאחד אין תווית פעילה — השדה כולו לא נכתב (push/values.js), כדי לא לכתוב רשימה חלקית.
  pushValue: (o, ctx) => (ctx.valuesByOpp?.get(String(o.id)) || []).map(nameKey).filter(Boolean),
};

export const SALES_SPEC = {
  key: "sales",
  route: "opportunities",
  linkColumn: C.link,
  nameOf: (o) => o.opportunity_title,
  // שלב 2 (29.12): שדות שיש להם לוגיקה ב-Base44 (ששת השדות) והשדות של החלטה 6 — Base44 קובע (to_monday).
  // שינוי שלהם ב-Monday לא נמשך, ומוחזר בסנכרון הבא לערך של Base44.
  // clearMonday (החלטה 21): שדות של הפנייה עצמה. נמחק ב-Base44 ← נמחק גם ב-Monday, רק ערך שסונכרן.
  // לא בשדות שמגיעים מרשומה קשורה (איש קשר, לקוח, ערכים): ריק שם יכול להיות רק קישור חסר.
  fields: [
    // שם הפריט (הוחלט, (א)): שם הלקוח. נכתב רק כשנוצר פריט חדש ב-Monday, ובפריט קיים לא מסונכרן.
    // לקוח בלי שם — שם הפנייה.
    nameField("opportunity_title", "שם (Campaign Name)", (o, ctx) => accountOf(o, ctx)?.account_name || o.opportunity_title, { direction: "create_only" }),
    // מספר הפנייה (26.12): Base44 נותן אותו וקובע. פנייה בלי מספר (ישנה) לא נוגעת בעמודה: לא נמחק ולא מושלם ב-Base44.
    numberField("inquiry_number", "מספר פניה", C.inquiry, (o) => o.inquiry_number, { direction: "to_monday", keepMonday: true }),
    statusField("sales_status", "סטטוס ליד", C.status, salesLabels, { direction: "to_monday", known: SALES_STATUS_LABELS, shownOf: salesStatusText }),
    statusField("account_category", "סוג גוף", C.category, (o, ctx) => categoryLabels(accountOf(o, ctx)), { direction: "to_monday", known: enumLabels("account_category") }),
    textField("requester_name", "שם איש קשר", C.contactName, contactName),
    phoneField("requester_phone", "טלפון", C.phone, contactPhone),
    emailField("requester_email", "מייל", C.email, contactEmail),
    enumField("job_title", "תפקיד בחברה", C.jobTitle, "job_title", (o, ctx) => contactOf(o, ctx)?.job_title),
    textField("registration_number", "חפ", C.registration, (o, ctx) => accountOf(o, ctx)?.registration_number),
    dateField("requested_date", "תאריך מבוקש להרצאה", C.requestedDate, (o) => base44DateTime(o.requested_date, o.requested_time), { direction: "to_monday", clearMonday: true }),
    // המיקום כטקסט: תמיד. המיקום במפה: רק בפנייה שיש לה קואורדינטות; בלעדיהן העמודה לא מושווית ולא נכתבת.
    textField("requested_address", "כתובת (טקסט)", C.address, (o) => o.requested_location, { direction: "to_monday", clearMonday: true }),
    locationField("requested_location", "מיקום במפה", C.location, (o) => o.requested_location, {
      direction: "to_monday",
      when: hasCoords,
      pushValue: (o) => ({ address: o.requested_location, lat: o.requested_location_lat, lng: o.requested_location_lng }),
    }),
    textField("event_purpose", "מטרת האירוע", C.purpose, (o) => o.event_purpose, { clearMonday: true }),
    textField("audience_description", "קהל", C.audience, (o) => o.audience_description, { clearMonday: true }),
    enumField("attendees_range", "כמות משתתפים", C.attendees, "attendees_range", (o) => o.attendees_range, { emptyLabel: "לא נקבע", clearMonday: true }),
    valuesField,
    // החלטה 10: עד האישור המחיר נדחף ל"מחיר פוטנציאלי". מהאישור הוא נדחף ל"עלות הרצאה" בבורד ההרצאות.
    numberField("quoted_amount", "מחיר פוטנציאלי", C.price, (o) => o.quoted_amount, { direction: "to_monday", clearMonday: true, when: (o) => o.sales_status !== "approved" }),
    enumField("lead_source", "מקור הליד", C.leadSource, "lead_source", (o) => o.lead_source, { clearMonday: true }),
    enumField("loss_reason", "סיבת הדחייה", C.lossReason, "loss_reason", (o) => o.loss_reason, { direction: "to_monday", clearMonday: true }),
    boolField("is_volunteer", "הרצאה בהתנדבות", C.volunteer, (o) => o.is_volunteer, "בהתנדבות", "בתשלום", { direction: "to_monday", nullAs: false }),
    {
      ...dateField("next_followup_at", "תאריך לפולואפ", C.followup, (o) => dayOf(base44Instant(o.next_followup_at))),
      direction: "to_monday",
      clearMonday: true,
      read: (m) => dateOnly(readDate(m.cols[C.followup])),
    },
    textField("internal_notes", "הערות", C.notes, (o) => o.internal_notes, { type: "long_text", clearMonday: true }),
    // כלל 8: "הערת סגירה" ו"אופן ההרצאה" — רק מ-Base44. "תאריך כניסת הליד": יום יצירת הפנייה, רק כשנוצר הפריט.
    textField("close_note", "הערת סגירה", C.closeNote, (o) => o.close_note, { type: "long_text", direction: "to_monday", clearMonday: true }),
    formatField(C.format, { direction: "to_monday", clearMonday: true }),
    dateField("lead_date", "תאריך כניסת הליד", C.leadDate, (o) => dayOf(base44Instant(o.created_date)), { direction: "create_only" }),
    // בדחיפה: הפריט בבורד הלקוחות שעמודת base44 שלו מצביעה על הלקוח של הפנייה (לפי מזהה, לא לפי שם).
    relationField("account", "לקוח (Duplicate of לקוחות משלמים)", C.customer, (o, ctx) => accountOf(o, ctx)?.account_name, {
      relationBoard: "customers",
      pushValue: (o) => o.account_id || null,
    }),
    // שלב 2, כלל 5 (החלטה 7): "מרצה מבוקש" — המרצה המבוקש בפנייה, רק מ-Base44 (המשובץ מופיע בבורד ההרצאות).
    // בדחיפה: הפריט בבורד המרצים שעמודת base44 שלו מצביעה על המרצה המבוקש (לפי מזהה). עריכה ב-Monday מוחזרת.
    // clearMonday: מבוקש שהוסר ב-Base44 נמחק גם מהפריט — רק כשהערך ב-Monday הוא מה שהסנכרון ראה.
    relationField("lecturer", "מרצה מבוקש", C.lecturer, (o, ctx) => lecturerName(o.requested_lecturer_id, ctx), {
      relationBoard: "lecturers",
      pushValue: (o) => o.requested_lecturer_id || null,
      clearMonday: true,
    }),
  ],
  // עמודת base44 ומזהה Monday קודם. אחר כך הצעה לקישור (צריך אישור). שם הפריט מושווה גם לשם הפנייה וגם לשם הלקוח,
  // כי ב-Monday שם הפריט הוא בדרך כלל שם הלקוח.
  matchers: [
    // מספר הפנייה ייחודי, קבוע ונכתב רק מ-Base44, ולכן התאמה ודאית (למשל פריט שעמודת base44 שלו נמחקה).
    { key: "inquiry_number", strong: true, item: (m) => inquiryKey(m.values.inquiry_number?.value), record: (o) => inquiryKey(o.inquiry_number) },
    {
      key: "name_date",
      strong: false,
      item: (m) => joinKey(m.name, dayOf(m.values.requested_date?.value)),
      record: (o, ctx) => namesOf(o, ctx).map((n) => joinKey(n, o.requested_date)),
    },
    {
      key: "email_name",
      strong: false,
      item: (m) => joinKey(emailKey(m.values.requester_email?.value), m.name),
      record: (o, ctx) => namesOf(o, ctx).map((n) => joinKey(requesterEmailKey(o, ctx), n)),
    },
    { key: "requester_email", strong: false, ambiguous: false, item: (m) => emailKey(m.values.requester_email?.value) || null, record: requesterEmailKey },
  ],
  // רק ב-Monday ← פנייה חדשה (החלטה 11): שם הלקוח, איש קשר, טלפון, מייל וסוג גוף. "נסגר ניצחון" נקבע רק ב-Base44.
  createRule: (m) => ({
    missing: [
      !m.name && "opportunity_title",
      !m.values.requester_name?.value && "requester_name",
      !m.values.requester_phone?.value && "requester_phone",
      !m.values.requester_email?.value && "requester_email",
      !m.values.account_category?.value && "account_category",
    ].filter(Boolean),
    blocked: m.values.sales_status?.value === "נסגר ניצחון" ? "status_needs_base44" : null,
  }),
  notes: [
    "\"סוג לקוח\" נשאר של Monday בלבד (החלטה 11), ולכן לא מושווה.",
    "\"מרצה מבוקש\": המרצה המבוקש בפנייה, רק מ-Base44 (החלטה 7). המשובץ מופיע בבורד ההרצאות.",
    "\"הרצאות\" (הקישור לבורד ההרצאות) נגזר מהקישור בבורד ההרצאות, ולא מושווה כאן.",
    "קישור ללקוח ולמרצה מושווה לפי שם הפריט המקושר, כי הרשומות ב-Base44 מקושרות היום לעותק הקודם.",
    "שם הפריט הוא שם הלקוח. הוא נכתב רק כשנוצר פריט חדש ב-Monday, ובפריט קיים לא מסונכרן.",
    "\"ערכים\" מושווים ונכתבים לפי שם התווית, ולא לפי מזהה. ערך ב-Base44 בלי תווית פעילה באותו שם לא ייכתב, ומסומן.",
  ],
};

// בדיקה כללית על "ערכים": ערכים ב-Base44 שאין להם תווית פעילה באותו שם ב-Monday. הסנכרון לא יוצר תוויות,
// ולכן ערכים כאלה לא ייכתבו (גם אם אף פנייה לא משתמשת בהם היום).
export function salesChecks(ctx) {
  const labels = ctx.labels?.get(C.values);
  if (!labels) return [];
  const r = resolveLabels((ctx.values || []).map((v) => v.value_name), labels);
  const count = (n) => (n === 1 ? "ערך אחד" : `${n} ערכים`);
  const out = [];
  if (r.missing.length) out.push({ code: "value_no_label", text: `${count(r.missing.length)} ב-Base44 בלי תווית באותו שם ב"ערכים", ולכן לא ייכתבו ל-Monday: ${r.missing.join(", ")}` });
  if (r.inactive.length) out.push({ code: "value_label_inactive", text: `${count(r.inactive.length)} ב-Base44 שהתווית שלהם ב"ערכים" מושבתת, ולכן לא ייכתבו ל-Monday: ${r.inactive.join(", ")}` });
  return out;
}

export function salesShadow({ items, opportunities, ctx }) {
  const report = runShadow({ spec: SALES_SPEC, items, records: opportunities, ctx });
  return { ...report, checks: salesChecks(ctx) };
}
