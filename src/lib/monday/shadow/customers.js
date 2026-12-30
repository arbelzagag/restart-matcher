// ── כלי פיתוח: דוח צל לבורד "לקוחות משלמים test_sync" מול הלקוחות ב-Base44. קריאה בלבד. ──
// הכללים מהמסמך: החלטה 6 (כל הלקוחות בבורד, "לקוח משלם" נקבע ב-Base44), 11 (פרטי / חברה), 15 (תוויות נוספות מותרות).
import { labelOf } from "@/lib/enum-labels";
import {
  emailField,
  enumLabels,
  linkField,
  multiField,
  nameField,
  phoneField,
  relationField,
  statusField,
  textField,
} from "@/lib/monday/shadow/columns";
import { CUSTOMERS_PREFERRED_COLUMN, PREFERRED_ON } from "@/lib/monday/contacts-board";
import { preferredContactOf } from "@/lib/monday/shadow/contact-links";
import { runShadow } from "@/lib/monday/shadow/engine";
import { categoryLabels } from "@/lib/monday/shadow/opportunity";
import { nameKey } from "@/lib/monday/shadow/values";

export const CUSTOMER_COLUMNS = {
  // "כתובת (טקסט חופשי)" (הוחלט 23.12): עמודת טקסט. עמודת המיקום ("מיקום", location_mknytdr5) לא מסונכרנת:
  // היא דורשת קואורדינטות, וללקוח ב-Base44 יש רק טקסט. כשיהיו קואורדינטות — לחבר בחזרה.
  address: "text_mmaa2jd9",
  category: "color_mknzgba9",
  industry: "dropdown_mknzbkh4",
  contactName: "text_mm847med",
  phone: "phone_mm84z9xy",
  email: "email_mm841gj3",
  registration: "text_mkpa4e2r",
  paying: "color_mma9kks6",
  // כלל 8 (אושר 28.12): פרטי הארגון עצמו (Account), רק מ-Base44.
  orgPhone: "phone_mmafktwh",
  orgEmail: "email_mmaftctg",
  website: "link_mmaf4rvq",
  link: "link_mma97cwe",
  // "איש קשר מועדף" (25.12): רק כשבורד אנשי הקשר והעמודה ידועים (contacts-board).
  ...(PREFERRED_ON ? { preferred: CUSTOMERS_PREFERRED_COLUMN } : {}),
};
export const CUSTOMER_COLUMN_IDS = Object.values(CUSTOMER_COLUMNS);
export const CUSTOMER_LABEL_COLUMNS = [CUSTOMER_COLUMNS.category, CUSTOMER_COLUMNS.industry, CUSTOMER_COLUMNS.paying];

const C = CUSTOMER_COLUMNS;
// איש הקשר שמוצג בבורד: המועדף (הוחלט 25.12) — הראשי, ואם אין — העכשווי הראשון ששויך ללקוח. ראו contact-links.
const primaryOf = (a, ctx) => preferredContactOf(a, ctx);
// ח.פ להשוואה: ספרות בלבד.
export const registrationKey = (v) => String(v ?? "").replace(/\D/g, "") || null;

// החלטה 6: "משלם" — יש לו הרצאה מאושרת בתשלום. פנייה לבד לא הופכת לקוח למשלם.
export const isPaying = (a, ctx) =>
  (ctx.oppsByAccount?.get(String(a.id)) || []).some((o) => o.sales_status === "approved" && o.is_volunteer !== true && o.no_client_charge !== true);

const INDUSTRY = enumLabels("industry");

export const CUSTOMERS_SPEC = {
  key: "customers",
  route: "accounts",
  linkColumn: C.link,
  nameOf: (a) => a.account_name,
  fields: [
    nameField("account_name", "שם", (a) => a.account_name),
    // clearMonday (החלטה 21): שדות של הלקוח עצמו. נמחק ב-Base44 ← נמחק גם ב-Monday, רק ערך שסונכרן.
    textField("registration_number", "ח.פ", C.registration, (a) => a.registration_number, {
      clearMonday: true,
      same: (x, y) => registrationKey(x) === registrationKey(y),
    }),
    // החלטה 6 (שלב 2): "פרטי / חברה" ו"תחום עיסוק" — Base44 קובע, עריכה ב-Monday מוחזרת.
    statusField("account_category", "פרטי / חברה", C.category, (a) => categoryLabels(a), {
      direction: "to_monday",
      known: enumLabels("account_category"),
      shownOf: (a) => categoryLabels(a)[0] || (a.customer_type ? labelOf("customer_type", a.customer_type) : null),
    }),
    // תוויות נוספות ב-Monday (שאין להן ערך ב-Base44) מותרות, ולא נחשבות הבדל.
    multiField("industry", "תחום עיסוק", C.industry, (a) => (a.industry || []).map((k) => labelOf("industry", k)), () => INDUSTRY, { direction: "to_monday" }),
    textField("address", "כתובת", C.address, (a) => a.address, { clearMonday: true }),
    textField("contact_name", "שם מלא (איש קשר ראשי)", C.contactName, (a, ctx) => primaryOf(a, ctx)?.full_name),
    // "טלפון" ו"מייל": של איש הקשר בלבד. הטלפון והמייל של הארגון — בעמודות שלהם (כלל 8; דוח החריגות 29.12: מייל הארגון נכתב ל"מייל").
    phoneField("contact_phone", "טלפון", C.phone, (a, ctx) => primaryOf(a, ctx)?.phone),
    emailField("contact_email", "מייל", C.email, (a, ctx) => primaryOf(a, ctx)?.email),
    phoneField("org_phone", "טלפון הארגון", C.orgPhone, (a) => a.phone, { direction: "to_monday", clearMonday: true }),
    emailField("org_email", "מייל הארגון", C.orgEmail, (a) => a.email, { direction: "to_monday", clearMonday: true }),
    linkField("website_domain", "אתר", C.website, (a) => a.website_domain, { direction: "to_monday", clearMonday: true }),
    statusField("paying", "לקוח משלם", C.paying, (a, ctx) => [isPaying(a, ctx) ? "משלם" : "לא משלם"], {
      direction: "to_monday",
      known: new Set(["משלם", "לא משלם"]),
    }),
    // בדחיפה: הפריט בבורד אנשי הקשר שעמודת base44 שלו מצביעה על איש הקשר המועדף (לפי מזהה). רק מ-Base44 ל-Monday.
    ...(PREFERRED_ON
      ? [
          relationField("preferred_contact", "איש קשר מועדף", C.preferred, (a, ctx) => primaryOf(a, ctx)?.full_name, {
            relationBoard: "contacts",
            pushValue: (a, ctx) => primaryOf(a, ctx)?.id || null,
          }),
        ]
      : []),
  ],
  // עמודת base44 ומזהה Monday קודם. אחר כך ח.פ (ייחודי), ואז שם ייחודי (הצעה לקישור, צריך אישור).
  // לקוח עם אותו ח.פ או אותו שם (רווחים לא נספרים) כמו לקוח שכבר יש לו פריט — לא נוצר לו פריט (דוח החריגות, 29.12).
  createGuard: ["registration", "name"],
  matchers: [
    { key: "registration", strong: true, item: (m) => registrationKey(m.values.registration_number?.value), record: (a) => registrationKey(a.registration_number) },
    { key: "name", strong: false, item: (m) => m.name, record: (a) => nameKey(a.account_name) || null },
  ],
  // רק ב-Monday ← לקוח חדש: שם חובה. ח.פ ייחודי — אם הוא כבר קיים, הפריט מותאם ללקוח הקיים.
  createRule: (m) => ({ missing: [!m.name && "account_name"].filter(Boolean) }),
  notes: [
    "\"מספר הרצאות נותרות\": אין לו שדה ב-Base44. לא מושווה.",
    "\"לידים\" נגזר מהקישור בבורד המכירות, ולא מושווה כאן.",
    "\"תחום עיסוק\": תוויות נוספות ב-Monday מותרות (החלטה 15). מושוות רק התוויות שיש להן ערך ב-Base44.",
  ],
};

export const customersShadow = ({ items, accounts, ctx }) => runShadow({ spec: CUSTOMERS_SPEC, items, records: accounts, ctx });
