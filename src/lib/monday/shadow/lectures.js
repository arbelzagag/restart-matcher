// ── כלי פיתוח: דוח צל לבורד "הרצאות test_sync" מול הפניות ב-Base44. קריאה בלבד. ──
// הכללים מהמסמך: החלטה 4 (Base44 יוצר את פריט ההרצאה בשיבוץ), 5 (הרצאה שנפתחת ישר בבורד), 9 (קהל יעד),
// 10 (מחיר), וטבלת הבעלות: מהשיחה והלאה Base44 קובע ונדחף ל-Monday.
import { labelOf } from "@/lib/enum-labels";
import {
  boolField,
  dateField,
  emailField,
  enumField,
  formatField,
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
  confirmedDay,
  contactEmail,
  contactName,
  contactPhone,
  dayOf,
  inquiryKey,
  joinKey,
  lecturerName,
  requesterEmailKey,
} from "@/lib/monday/shadow/opportunity";
import { base44DateTime, base44Instant, emailKey, readRelation } from "@/lib/monday/shadow/values";

export const LECTURE_COLUMNS = {
  status: "color_mknyjkac",
  datetime: "date_mknyd0fd",
  lecturer: "board_relation_mm1zq15n",
  address: "text_mm452s90",
  invitation: "color_mm0nga5b",
  accessible: "color_mm0f3eqm",
  audience: "text_mkxrceae",
  contactName: "text_mkny4y1m",
  phone: "phone_mm4s19h8",
  email: "email_mknytzh6",
  customer: "board_relation_mknybj5j",
  volunteer: "color_mkv4yqrp",
  price: "numeric_mkny11qr",
  fee: "numeric_mm8cgwbs",
  attendees: "numeric_mkvty2vf",
  leadSource: "color_mknywps0",
  project: "single_selected0mf8l",
  link: "link_mma92g6a",
  // "מספר פנייה" (26.12, עמודת Numbers): מספר הפנייה הקבוע של Base44.
  inquiry: "numeric_mmadh611",
  // כלל 8 (אושר 28.12): עמודות חדשות, רק מ-Base44.
  format: "color_mmafv13w",
  notHeld: "color_mmafgz9n",
  received: "numeric_mmafhseq",
  paymentNote: "text_mmafsqg5",
  // כלל 7 (אושר 30.12): עמודות קיימות, רק מ-Base44.
  collection: "color_mknyd9vf",
  collectionDate: "date_mm6bze36",
};
export const LECTURE_COLUMN_IDS = Object.values(LECTURE_COLUMNS);
export const LECTURE_LABEL_COLUMNS = [
  LECTURE_COLUMNS.status,
  LECTURE_COLUMNS.invitation,
  LECTURE_COLUMNS.accessible,
  LECTURE_COLUMNS.volunteer,
  LECTURE_COLUMNS.leadSource,
  LECTURE_COLUMNS.project,
  LECTURE_COLUMNS.format,
  LECTURE_COLUMNS.notHeld,
  LECTURE_COLUMNS.collection,
];

// "סטטוס" ← לפי מצב ההרצאה ב-Base44. "שיחה ראשונית" ו"עוד לא קורה בוודאות" מושבתות ונקראות כריקות.
const BY_OPERATIONAL = {
  not_started: ["ממתין"],
  awaiting_assignment: ["ממתין"],
  coordinating: ["ממתין"],
  availability_received: ["Match"],
  assigned: ["נסגר"],
  completed: ["התקיימה"],
  not_held: ["לא התקיימה"],
  cancelled: ["בוטל"],
};
export function lectureLabels(o) {
  if (o.sales_status === "approved") return BY_OPERATIONAL[o.operational_status] || [];
  // פנייה ששוחזרה חוזרת ל"ממתין" (החלטה 4). פנייה שלא יצאה לפועל ← "בוטל".
  return o.sales_status === "did_not_happen" ? ["בוטל"] : ["ממתין"];
}
export const LECTURE_STATUS_LABELS = new Set(Object.values(BY_OPERATIONAL).flat());
// סטטוסים שתלויים בלוגיקה של Base44 (זמינות, שיבוץ, מחיר מאושר) — פריט כזה לא פותח פנייה (החלטה 5).
const NEEDS_BASE44 = new Set(["Match", "נסגר", "התקיימה"]);

// פריט הרצאה נוצר ב-Base44 בשיבוץ (החלטה 4). פנייה שבוטלה אחרי שיבוץ — הפריט נשאר עם "בוטל".
export const lectureOnBoard = (o) =>
  o.sales_status === "approved" &&
  (["assigned", "completed", "not_held"].includes(o.operational_status) || (o.operational_status === "cancelled" && !!o.assigned_lecturer_id));

const C = LECTURE_COLUMNS;
const customerName = (m) => readRelation(m.cols[C.customer]).names[0] || null;

export const LECTURES_SPEC = {
  key: "lectures",
  route: "opportunities",
  linkColumn: C.link,
  nameOf: (o) => o.opportunity_title,
  onBoard: lectureOnBoard,
  fields: [
    // שם הפריט (הוחלט, כמו במכירות): שם הלקוח, ולקוח בלי שם מקבל את שם הפנייה. נכתב רק כשנוצר פריט חדש ב-Monday,
    // ובפריט קיים לא מסונכרן.
    nameField("opportunity_title", "שם (Name)", (o, ctx) => accountOf(o, ctx)?.account_name || o.opportunity_title, { direction: "create_only" }),
    // מספר הפנייה (26.12): Base44 נותן אותו וקובע. פנייה בלי מספר (ישנה) לא נוגעת בעמודה: לא נמחק ולא מושלם ב-Base44.
    numberField("inquiry_number", "מספר פנייה", C.inquiry, (o) => o.inquiry_number, { direction: "to_monday", keepMonday: true }),
    statusField("operational_status", "סטטוס", C.status, lectureLabels, {
      direction: "to_monday",
      known: LECTURE_STATUS_LABELS,
      shownOf: (o) => (o.sales_status === "approved" ? labelOf("operational_status", o.operational_status) : labelOf("sales_status", o.sales_status)) || null,
    }),
    // המועד המאושר. בלי מועד מאושר (הרצאה ששוחזרה ועוד לא שובצה) — המועד המבוקש (החלטת רפאל, 27.12).
    dateField("confirmed_datetime", "תאריך ושעה", C.datetime,
      (o) => base44Instant(o.confirmed_datetime) || base44DateTime(o.requested_date, o.requested_time), { direction: "to_monday", clearMonday: true }),
    // בדחיפה: הפריט בבורד המרצים שעמודת base44 שלו מצביעה על המרצה המשובץ (לפי מזהה, לא לפי שם).
    // clearMonday: מרצה ששוחרר (שחזור, שחרור שיבוץ) נמחק גם מהפריט — רק כשהערך ב-Monday הוא מה שהסנכרון ראה (החלטת רפאל, 27.12).
    relationField("assigned_lecturer", "מרצה (Duplicate of רשימת מרצים)", C.lecturer, (o, ctx) => lecturerName(o.assigned_lecturer_id, ctx), {
      relationBoard: "lecturers",
      pushValue: (o) => o.assigned_lecturer_id || null,
      clearMonday: true,
    }),
    // clearMonday (החלטה 21): שדות של ההרצאה עצמה. נמחק ב-Base44 ← נמחק גם ב-Monday, רק ערך שסונכרן.
    // הכתובת המאושרת. בלי כתובת מאושרת — הכתובת המבוקשת, כמו בתאריך (דוח החריגות, 29.12: הכתובת נשארה ריקה).
    textField("confirmed_location", "כתובת", C.address, (o) => o.confirmed_location || o.requested_location, { direction: "to_monday", clearMonday: true }),
    relationField("account", "לקוח (Duplicate of לקוחות משלמים)", C.customer, (o, ctx) => accountOf(o, ctx)?.account_name, {
      relationBoard: "customers",
      pushValue: (o) => o.account_id || null,
    }),
    textField("requester_name", "איש קשר", C.contactName, contactName, { direction: "to_monday" }),
    phoneField("requester_phone", "מספר איש קשר", C.phone, contactPhone, { direction: "to_monday" }),
    emailField("requester_email", "מייל איש קשר", C.email, contactEmail, { direction: "to_monday" }),
    textField("audience_description", "קהל היעד", C.audience, (o) => o.audience_description, { direction: "to_monday", clearMonday: true }),
    boolField("invitation_sent", "האם נשלח זימון", C.invitation, (o) => o.invitation_sent, "v", null, { direction: "to_monday" }),
    boolField("is_accessible", "נגישות", C.accessible, (o) => o.is_accessible, "נגיש", "לא נגיש", { direction: "to_monday" }),
    boolField("is_volunteer", "הרצאה בהתנדבות", C.volunteer, (o) => o.is_volunteer, "בהתנדבות", "בתשלום", { direction: "to_monday", nullAs: false }),
    numberField("quoted_amount", "עלות הרצאה", C.price, (o) => o.quoted_amount, { direction: "to_monday", clearMonday: true }),
    numberField("lecturer_fee", "שכר מרצה", C.fee, (o) => o.lecturer_fee, { direction: "to_monday", clearMonday: true }),
    numberField("actual_attendees", "כמות משתתפים", C.attendees, (o) => o.actual_attendees, { clearMonday: true }),
    enumField("lead_source", "מקור הליד", C.leadSource, "lead_source", (o) => o.lead_source, { direction: "to_monday", clearMonday: true }),
    // "פרויקט": פריט ש-Base44 יוצר מקבל "עצמאי ריסטארט". בפריט קיים לא מושווה.
    statusField("project", "פרויקט", C.project, () => ["עצמאי ריסטארט"], {
      direction: "create_only",
      known: new Set(["עצמאי ריסטארט", "מוקד חינוך", "בית ברל", "יד לבנים"]),
    }),
    // כלל 8 (אושר 28.12): רק מ-Base44. עריכה ב-Monday מוחזרת; מחיקה ב-Base44 מוחקת (רק ערך שסונכרן).
    formatField(C.format, { direction: "to_monday", clearMonday: true }),
    enumField("not_held_reason", "סיבה שלא התקיימה", C.notHeld, "not_held_reason", (o) => o.not_held_reason, { direction: "to_monday", clearMonday: true }),
    numberField("client_payment_amount", "סכום שהתקבל", C.received, (o) => o.client_payment_amount, { direction: "to_monday", clearMonday: true }),
    textField("client_payment_note", "הערת תשלום", C.paymentNote, (o) => o.client_payment_note, { direction: "to_monday", clearMonday: true }),
    // כלל 7 (אושר 30.12): Base44 קובע. תוויות ישנות ומושבתות ב-Monday נשארות עד ש-Base44 קובע ערך.
    enumField("client_payment_status", "סטטוס גבייה", C.collection, "payment_status", (o) => o.client_payment_status, { direction: "to_monday", clearMonday: true }),
    dateField("client_payment_date", "תאריך גבייה", C.collectionDate, (o) => o.client_payment_date, { direction: "to_monday", clearMonday: true }),
  ],
  // עמודת base44 ומזהה Monday קודם. אחר כך הצעה לקישור (צריך אישור): לקוח + יום, שם (פנייה או לקוח) + יום, או מייל איש הקשר.
  matchers: [
    // מספר הפנייה ייחודי, קבוע ונכתב רק מ-Base44, ולכן התאמה ודאית (למשל פריט שעמודת base44 שלו נמחקה).
    { key: "inquiry_number", strong: true, item: (m) => inquiryKey(m.values.inquiry_number?.value), record: (o) => inquiryKey(o.inquiry_number) },
    {
      key: "account_date",
      strong: false,
      item: (m) => joinKey(customerName(m), dayOf(m.values.confirmed_datetime?.value)),
      record: (o, ctx) => joinKey(accountOf(o, ctx)?.account_name, confirmedDay(o)),
    },
    {
      key: "name_date",
      strong: false,
      item: (m) => joinKey(m.name, dayOf(m.values.confirmed_datetime?.value)),
      // שם הפריט יכול להיות שם הפנייה או שם הלקוח.
      record: (o, ctx) => [o.opportunity_title, accountOf(o, ctx)?.account_name].map((n) => joinKey(n, confirmedDay(o))),
    },
    { key: "requester_email", strong: false, ambiguous: false, item: (m) => emailKey(m.values.requester_email?.value) || null, record: requesterEmailKey },
  ],
  // רק ב-Monday ← פנייה (החלטה 5): רק בסטטוס "ממתין", עם איש קשר, טלפון, מייל ולקוח מקושר (ממנו סוג הלקוח).
  createRule: (m) => {
    const status = m.values.operational_status?.value;
    return {
      missing: [
        !m.values.requester_name?.value && "requester_name",
        !m.values.requester_phone?.value && "requester_phone",
        !m.values.requester_email?.value && "requester_email",
        !customerName(m) && "account",
      ].filter(Boolean),
      blocked: status === "ממתין" ? null : NEEDS_BASE44.has(status) ? "status_needs_base44" : "status_not_pre_assignment",
    };
  },
  notes: [
    "שם הפריט: שם הלקוח, ולקוח בלי שם מקבל את שם הפנייה. נכתב רק כשנוצר פריט חדש ב-Monday, ובפריט קיים לא מסונכרן.",
    "שולם שכר מרצה, סוג קבלה, סטטוס גבייה ותאריך גבייה: של Monday אחרי ההרצאה, ועוד אין להם מיפוי. לא מושווים.",
    "\"פרויקט\" מקבל \"עצמאי ריסטארט\" רק בפריט ש-Base44 יוצר. בפריט קיים לא מושווה.",
    "פריט ב-Base44 שאמור להיות בבורד: פנייה מאושרת עם מרצה משובץ (שובץ, התקיימה, לא התקיימה, או בוטלה אחרי שיבוץ).",
  ],
};

export const lecturesShadow = ({ items, opportunities, ctx }) => runShadow({ spec: LECTURES_SPEC, items, records: opportunities, ctx });
