// ── כלי פיתוח: דוח צל לבורד "מכירת הרצאות test_sync" מול הפניות ב-Base44. קריאה בלבד. ──
// הכללים מהמסמך: החלטה 3 (סטטוס ליד), 9 (הערות), 10 (מחיר), 11 (סוג גוף), 12 (כמות משתתפים), 15 (לא מנחשים).
import {
  boolField,
  dateField,
  emailField,
  enumField,
  enumLabels,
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
  joinKey,
  lecturerName,
  requesterEmailKey,
  salesStatusText,
} from "@/lib/monday/shadow/opportunity";
import { base44DateTime, base44Instant, blank, emailKey, nameKey, readDate, readDropdown, sameSet } from "@/lib/monday/shadow/values";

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

// "ערכים": מושווים לפי שם התווית. מזהה התווית (Value.monday_label_id) נבדק בנפרד (salesChecks),
// כי הסנכרון כותב לפי המזהה, ומזהה שמצביע על תווית אחרת היה כותב ערך שגוי.
const valuesField = {
  field: "values",
  label: "ערכים",
  col: C.values,
  direction: "both",
  read: (m, ctx) => {
    const d = readDropdown(m.cols[C.values], ctx.labels?.get(C.values)?.names);
    return { value: d.labels.length ? d.labels : null, shown: d.shown, ids: d.ids };
  },
  base44: (o, ctx) => {
    const list = ctx.valuesByOpp?.get(String(o.id)) || [];
    const names = list.map((v) => nameKey(v.value_name)).filter(Boolean);
    const problems = list.some((v) => blank(v.monday_label_id)) ? [{ code: "value_without_label" }] : [];
    // מה הסנכרון היה כותב בפועל לפי המזהים (מוצג כשיש הבדל).
    const byId = ctx.labels?.get(C.values)?.names;
    const write = byId
      ? list.filter((v) => !blank(v.monday_label_id)).map((v) => byId.get(String(v.monday_label_id)) || `#${v.monday_label_id}`).join(", ") || null
      : null;
    return { value: names.length ? names : null, shown: names.join(", ") || null, write, problems };
  },
  same: (a, b) => (blank(a) && blank(b)) || sameSet(a, b),
};

export const SALES_SPEC = {
  key: "sales",
  route: "opportunities",
  linkColumn: C.link,
  nameOf: (o) => o.opportunity_title,
  fields: [
    // שם הפריט: ב-Monday הוא היום שם הלקוח, וב-Base44 שם הפנייה. עוד לא הוחלט מה נכתב, ולכן מוצג בלבד.
    nameField("opportunity_title", "שם (Campaign Name)", (o) => o.opportunity_title, { direction: "undecided" }),
    statusField("sales_status", "סטטוס ליד", C.status, salesLabels, { known: SALES_STATUS_LABELS, shownOf: salesStatusText }),
    statusField("account_category", "סוג גוף", C.category, (o, ctx) => categoryLabels(accountOf(o, ctx)), { known: enumLabels("account_category") }),
    textField("requester_name", "שם איש קשר", C.contactName, contactName),
    phoneField("requester_phone", "טלפון", C.phone, contactPhone),
    emailField("requester_email", "מייל", C.email, contactEmail),
    enumField("job_title", "תפקיד בחברה", C.jobTitle, "job_title", (o, ctx) => contactOf(o, ctx)?.job_title),
    textField("registration_number", "חפ", C.registration, (o, ctx) => accountOf(o, ctx)?.registration_number),
    dateField("requested_date", "תאריך מבוקש להרצאה", C.requestedDate, (o) => base44DateTime(o.requested_date, o.requested_time)),
    locationField("requested_location", "מיקום", C.location, (o) => o.requested_location),
    textField("event_purpose", "מטרת האירוע", C.purpose, (o) => o.event_purpose),
    textField("audience_description", "קהל", C.audience, (o) => o.audience_description),
    enumField("attendees_range", "כמות משתתפים", C.attendees, "attendees_range", (o) => o.attendees_range, { emptyLabel: "לא נקבע" }),
    valuesField,
    // החלטה 10: עד האישור המחיר מסונכרן עם "מחיר פוטנציאלי". מהאישור הוא נדחף ל"עלות הרצאה" בבורד ההרצאות.
    numberField("quoted_amount", "מחיר פוטנציאלי", C.price, (o) => o.quoted_amount, { when: (o) => o.sales_status !== "approved" }),
    enumField("lead_source", "מקור הליד", C.leadSource, "lead_source", (o) => o.lead_source),
    enumField("loss_reason", "סיבת הדחייה", C.lossReason, "loss_reason", (o) => o.loss_reason),
    boolField("is_volunteer", "הרצאה בהתנדבות", C.volunteer, (o) => o.is_volunteer, "בהתנדבות", "בתשלום", { nullAs: false }),
    {
      ...dateField("next_followup_at", "תאריך לפולואפ", C.followup, (o) => dayOf(base44Instant(o.next_followup_at))),
      read: (m) => dateOnly(readDate(m.cols[C.followup])),
    },
    textField("internal_notes", "הערות", C.notes, (o) => o.internal_notes),
    relationField("account", "לקוח (Duplicate of לקוחות משלמים)", C.customer, (o, ctx) => accountOf(o, ctx)?.account_name),
    // לא הוחלט אם העמודה היא המרצה המבוקש או המשובץ — רק מוצג.
    relationField("lecturer", "רשימת מרצים - הרצאות", C.lecturer, (o, ctx) => lecturerName(o.assigned_lecturer_id || o.requested_lecturer_id, ctx), {
      direction: "undecided",
    }),
  ],
  // עמודת base44 ומזהה Monday קודם. אחר כך הצעה לקישור (צריך אישור). שם הפריט מושווה גם לשם הפנייה וגם לשם הלקוח,
  // כי ב-Monday שם הפריט הוא בדרך כלל שם הלקוח.
  matchers: [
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
    "\"רשימת מרצים - הרצאות\": עוד לא הוחלט אם זה המרצה המבוקש או המשובץ. מוצג בלבד.",
    "\"הרצאות\" (הקישור לבורד ההרצאות) נגזר מהקישור בבורד ההרצאות, ולא מושווה כאן.",
    "קישור ללקוח ולמרצה מושווה לפי שם הפריט המקושר, כי הרשומות ב-Base44 מקושרות היום לעותק הקודם.",
    "שם הפריט: ב-Monday הוא היום שם הלקוח, וב-Base44 שם הפנייה. עוד לא הוחלט מה נכתב, ולכן מוצג בלבד.",
    "\"ערכים\" מושווים לפי שם התווית. מזהי התוויות נבדקים בנפרד, ברשימת הבדיקות.",
  ],
};

// בדיקות כלליות על "ערכים": מזהה תווית שלא קיים, מזהה שמצביע על תווית בשם אחר, וערך בלי מזהה שיש לו תווית באותו שם.
export function salesChecks(ctx) {
  const names = ctx.labels?.get(C.values)?.names;
  if (!names) return [];
  const idByName = new Map([...names].map(([id, name]) => [name, id]));
  const out = [];
  for (const v of ctx.values || []) {
    const name = nameKey(v.value_name);
    const want = idByName.get(name);
    const hint = want ? ` (התווית "${name}" היא מזהה ${want})` : ` (אין ב-Monday תווית בשם "${name}")`;
    if (blank(v.monday_label_id)) {
      if (want) out.push({ code: "value_label_unset", text: `${name}: אין מזהה תווית ב-Base44${hint}` });
      continue;
    }
    const id = String(v.monday_label_id);
    if (!names.has(id)) out.push({ code: "value_label_missing", text: `${name}: אין תווית עם המזהה ${id} ב"ערכים"${hint}` });
    else if (names.get(id) !== name) out.push({ code: "value_label_mismatch", text: `${name}: המזהה ${id} הוא "${names.get(id)}" ב-Monday${hint}` });
  }
  return out;
}

export function salesShadow({ items, opportunities, ctx }) {
  const report = runShadow({ spec: SALES_SPEC, items, records: opportunities, ctx });
  return { ...report, checks: salesChecks(ctx) };
}
