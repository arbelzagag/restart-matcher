// ── כלי פיתוח: דוח צל לבורד "תשלומים חודשיים מרצים test_sync". קריאה בלבד. ──
// הבורד של Monday (המסמך: גבייה, קבלות ותשלום למרצה נערכים ב-Monday, ו-Base44 רק מציג). הסנכרון לא כותב בו.
// כל פריט: מרצה וחודש. הדוח בודק שהמרצה המקושר מותאם ל-Base44, מה יציגו המראות מבורד המרצים אחרי הסנכרון,
// ומציג לבדיקה את ההרצאות של המרצה ב-Base44 באותו חודש.
import { labelOf } from "@/lib/enum-labels";
import { LECTURER_COLUMNS } from "@/lib/monday/shadow/lecturers";
import { joinShown, linkedRecords, runLinked, sourceValues } from "@/lib/monday/shadow/linked";
import { confirmedDay } from "@/lib/monday/shadow/opportunity";
import { blank, emailKey, nameKey, readDate, readDropdown, readEmail, readNumber, readPhone, readStatus, readText, sameSet, toE164 } from "@/lib/monday/shadow/values";

export const PAYMENT_COLUMNS = {
  lecturer: "board_relation_mm196kcx",
  // "מספר טלפון" (30.12): מחליפה את המראה הישן "טלפון" (lookup_mm197jt9), שמציג עמודה שכבר לא קיימת בבורד המרצים.
  phone: "lookup_mmahmfyt",
  email: "lookup_mm19rzt0",
  bank: "lookup_mm19fysh",
  docDate: "date4",
  month: "dropdown_mm19tsr6",
  cost: "numeric_mm15qvv2",
  details: "long_textanxon18r",
  status: "color_mm19fscw",
};
const P = PAYMENT_COLUMNS;
// המראות לא נקראים מהבורד הזה: הערך שלהם נלקח מהפריט המקושר בבורד המרצים (זה מה שהם מציגים).
export const PAYMENT_COLUMN_IDS = [P.lecturer, P.docDate, P.month, P.cost, P.details, P.status];
export const PAYMENT_LABEL_COLUMNS = [P.month, P.status];

const LECTURERS_BOARD = "18445214507";
const HE_MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

// החודש של הפריט ← "YYYY-MM". השנה לפי תאריך הוצאת המסמך: חודש שאחרי החודש הבא של המסמך שייך לשנה הקודמת
// (מסמך מינואר על הרצאות מדצמבר). בלי חודש אחד או בלי תאריך — אין תקופה.
export function periodOf(monthLabels, docDate) {
  if (!Array.isArray(monthLabels) || monthLabels.length !== 1 || !docDate) return null;
  const month = HE_MONTHS.indexOf(nameKey(monthLabels[0])) + 1;
  const [y, dm] = String(docDate).slice(0, 7).split("-").map(Number);
  if (!month || !y || !dm) return null;
  const year = month > dm + 1 ? y - 1 : y;
  return `${year}-${String(month).padStart(2, "0")}`;
}

// ההרצאות של המרצים באותו חודש ב-Base44: פנייה מאושרת שלא בוטלה ולא "לא התקיימה".
export function monthLectures(lecturerIds, period, opportunities) {
  const ids = new Set(lecturerIds.map(String));
  return opportunities.filter(
    (o) =>
      ids.has(String(o.assigned_lecturer_id)) &&
      (confirmedDay(o) || "").startsWith(period) &&
      o.sales_status === "approved" &&
      !["cancelled", "not_held"].includes(o.operational_status)
  );
}

const lecturersOf = (row, ctx) => linkedRecords(row, "lecturer", ctx.lecturers);
const periodOfItem = (m, ctx) => periodOf(readDropdown(m.cols[P.month], ctx.labels?.get(P.month)?.names).labels, readDate(m.cols[P.docDate]).value);
// ההרצאות של החודש, או null כשאין מרצה מותאם או תקופה.
function lecturesOfItem(m, ctx, row) {
  const recs = lecturersOf(row, ctx);
  const period = periodOfItem(m, ctx);
  if (!recs?.length || !period) return null;
  return { period, list: monthLectures(recs.map((r) => r.id), period, ctx.opportunityList || []) };
}
const unresolved = (m, ctx) => ({ unresolved: true, value: null, shown: periodOfItem(m, ctx) ? null : "אין חודש אחד או תאריך מסמך" });

const source = (m, ctx, read) => sourceValues(m, P.lecturer, ctx.sourceItems || new Map(), read);
const listValue = (list) => {
  const vals = [...new Set(list.filter((v) => !blank(v)))];
  return vals.length ? vals : null;
};
const sameList = (a, b) => (blank(a) && blank(b)) || sameSet(a, b);
const filled = (v) => (v ? "מולא" : null);

export const PAYMENTS_SPEC = {
  key: "payments",
  owner: "monday_board",
  links: [
    {
      key: "lecturer",
      label: "רשימת מרצים - הרצאות",
      col: P.lecturer,
      board: LECTURERS_BOARD,
      route: "lecturers",
      single: true,
      pairs: (ctx) => ctx.lecturerPairs || new Map(),
      recordName: (id, ctx) => ctx.lecturers?.get(String(id))?.full_name,
    },
  ],
  fields: [
    {
      field: "full_name",
      label: "שם מלא",
      kind: "info",
      read: (m) => ({ value: m.name, shown: m.name }),
      base44: (m, ctx, row) => {
        const recs = lecturersOf(row, ctx);
        if (!recs) return { unresolved: true, value: null, shown: null };
        const names = recs.map((r) => nameKey(r.full_name)).filter(Boolean);
        return { value: names.join(", ") || null, shown: names.join(", ") || null };
      },
      same: (a, b) => nameKey(a) === nameKey(b),
    },
    {
      field: "email",
      label: "מייל (מראה מבורד המרצים)",
      kind: "mirror",
      mirror: P.email,
      read: (m, ctx) => {
        const list = source(m, ctx, (c) => readEmail(c[LECTURER_COLUMNS.email]).value);
        return { value: listValue(list.map(emailKey)), shown: joinShown(list) };
      },
      base44: (m, ctx, row) => {
        const recs = lecturersOf(row, ctx);
        if (!recs) return { unresolved: true, value: null, shown: null };
        return { value: listValue(recs.map((r) => emailKey(r.email))), shown: joinShown(recs.map((r) => r.email)) };
      },
      same: sameList,
    },
    {
      field: "phone",
      label: "טלפון (מראה מבורד המרצים)",
      kind: "mirror",
      mirror: P.phone,
      read: (m, ctx) => {
        const list = source(m, ctx, (c) => readPhone(c[LECTURER_COLUMNS.phone]));
        return { value: listValue(list.map((p) => p.value)), shown: joinShown(list.map((p) => p.shown)) };
      },
      base44: (m, ctx, row) => {
        const recs = lecturersOf(row, ctx);
        if (!recs) return { unresolved: true, value: null, shown: null };
        return { value: listValue(recs.map((r) => toE164(r.phone) || r.phone)), shown: joinShown(recs.map((r) => r.phone)) };
      },
      same: sameList,
    },
    {
      // פרטי בנק: רק אם מולא, כי התוכן לא נקרא לדוח. החלטה 7 (עודכנה 28.12): Base44 גובר תמיד — המקור בבורד
      // המרצים זהה ל-Base44, וריק כש-Base44 ריק, ולכן גם המראה כאן.
      field: "bank_details",
      label: "פרטי חשבון בנק (מראה, רק אם מולא)",
      kind: "mirror",
      mirror: P.bank,
      read: (m, ctx) => {
        const any = source(m, ctx, (c) => !!readText(c[LECTURER_COLUMNS.bank]).value).some(Boolean);
        return { value: filled(any), shown: filled(any) };
      },
      base44: (m, ctx, row) => {
        const recs = lecturersOf(row, ctx);
        if (!recs) return { unresolved: true, value: null, shown: null };
        const any = recs.some((r) => r.bank_filled);
        return { value: filled(any), shown: filled(any) };
      },
    },
    {
      field: "month",
      label: "חודש ההרצאות",
      kind: "monday",
      read: (m, ctx) => {
        const d = readDropdown(m.cols[P.month], ctx.labels?.get(P.month)?.names);
        return { value: d.labels.length ? d.labels : null, shown: d.shown };
      },
      base44: (m, ctx) => {
        const period = periodOfItem(m, ctx);
        return period ? { value: period, shown: `הדוח בודק את ${period}` } : null;
      },
    },
    { field: "doc_date", label: "תאריך הוצאת מסמך", kind: "monday", read: (m) => readDate(m.cols[P.docDate]) },
    {
      field: "cost",
      label: "עלות",
      kind: "info",
      read: (m) => readNumber(m.cols[P.cost]),
      base44: (m, ctx, row) => {
        const got = lecturesOfItem(m, ctx, row);
        if (!got) return unresolved(m, ctx);
        const sum = got.list.reduce((acc, o) => acc + (Number(o.lecturer_fee) || 0), 0);
        return { value: sum, shown: `${sum} (שכר מרצה, ${got.list.length} הרצאות ב-${got.period})` };
      },
      same: (a, b) => (blank(a) && blank(b)) || Number(a) === Number(b),
    },
    {
      field: "accounting_status",
      label: "סטטוס - הנהלת חשבונות",
      kind: "monday",
      read: (m, ctx) => readStatus(m.cols[P.status], ctx.labels?.get(P.status)),
      base44: (m, ctx, row) => {
        const got = lecturesOfItem(m, ctx, row);
        // בלי סטטוס באף הרצאה: מוצג כריק, כמו שדה ריק.
        if (!got?.list.length || got.list.every((o) => !o.lecturer_payment_status)) return null;
        const labels = [...new Set(got.list.map((o) => labelOf("payment_status", o.lecturer_payment_status, "lecturer") || "ריק"))];
        return { value: null, shown: `תשלום למרצה: ${labels.join(", ")}` };
      },
    },
    {
      field: "details",
      label: "פירוט הרצאות",
      kind: "monday",
      read: (m) => readText(m.cols[P.details]),
      base44: (m, ctx, row) => {
        const got = lecturesOfItem(m, ctx, row);
        if (!got?.list.length) return null;
        return { value: null, shown: got.list.map((o) => `${o.opportunity_title || "(בלי שם)"} (${confirmedDay(o)})`).join(", ") };
      },
    },
  ],
  notes: [
    "הבורד של Monday: הסנכרון לא כותב בו ולא יוצר ממנו רשומות ב-Base44 (המסמך: תשלומים — לא נוצר כלום).",
    "המראות (מייל, טלפון, פרטי בנק) מוצגים לפי הערך היום בפריט המקושר בבורד המרצים, מול מה שיהיה בו אחרי הסנכרון לפי Base44.",
    "פרטי בנק: נבדק רק אם מולא. התוכן לא נקרא לדוח.",
    "עלות, סטטוס ופירוט: מוצגים מול ההרצאות של המרצה ב-Base44 באותו חודש, לבדיקה בלבד. השנה לפי תאריך הוצאת המסמך.",
    "הקבצים (חשבון עסקה, חשבונית) ועמודת Internal Requests לא נקראים.",
  ],
};

export const paymentsShadow = ({ items, ctx }) => runLinked({ spec: PAYMENTS_SPEC, items, ctx });
