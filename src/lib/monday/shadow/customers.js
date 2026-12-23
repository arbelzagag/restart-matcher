// ── כלי פיתוח: דוח צל לבורד "לקוחות משלמים test_sync" מול הלקוחות ב-Base44. קריאה בלבד. ──
// הכללים מהמסמך: החלטה 6 (כל הלקוחות בבורד, "לקוח משלם" נקבע ב-Base44), 11 (פרטי / חברה), 15 (תוויות נוספות מותרות).
import { labelOf } from "@/lib/enum-labels";
import {
  emailField,
  enumLabels,
  locationField,
  multiField,
  nameField,
  phoneField,
  statusField,
  textField,
} from "@/lib/monday/shadow/columns";
import { runShadow } from "@/lib/monday/shadow/engine";
import { categoryLabels } from "@/lib/monday/shadow/opportunity";
import { nameKey } from "@/lib/monday/shadow/values";

export const CUSTOMER_COLUMNS = {
  address: "location_mknytdr5",
  category: "color_mknzgba9",
  industry: "dropdown_mknzbkh4",
  contactName: "text_mm847med",
  phone: "phone_mm84z9xy",
  email: "email_mm841gj3",
  registration: "text_mkpa4e2r",
  paying: "color_mma9kks6",
  link: "link_mma97cwe",
};
export const CUSTOMER_COLUMN_IDS = Object.values(CUSTOMER_COLUMNS);
export const CUSTOMER_LABEL_COLUMNS = [CUSTOMER_COLUMNS.category, CUSTOMER_COLUMNS.industry, CUSTOMER_COLUMNS.paying];

const C = CUSTOMER_COLUMNS;
const primaryOf = (a, ctx) => ctx.contacts?.get(String(a.primary_contact_id)) || null;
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
    textField("registration_number", "ח.פ", C.registration, (a) => a.registration_number, {
      same: (x, y) => registrationKey(x) === registrationKey(y),
    }),
    statusField("account_category", "פרטי / חברה", C.category, (a) => categoryLabels(a), {
      known: enumLabels("account_category"),
      shownOf: (a) => categoryLabels(a)[0] || (a.customer_type ? labelOf("customer_type", a.customer_type) : null),
    }),
    // תוויות נוספות ב-Monday (שאין להן ערך ב-Base44) מותרות, ולא נחשבות הבדל.
    multiField("industry", "תחום עיסוק", C.industry, (a) => (a.industry || []).map((k) => labelOf("industry", k)), () => INDUSTRY),
    // בדחיפה: עמודת המיקום ב-Monday דורשת קואורדינטות, וללקוח ב-Base44 יש רק טקסט. ממתין להחלטה.
    locationField("address", "כתובת", C.address, (a) => a.address, {
      push: false,
      pushNote: "ב-Monday זו עמודת מיקום, שדורשת קואורדינטות. ללקוח ב-Base44 יש רק טקסט.",
    }),
    textField("contact_name", "שם מלא (איש קשר ראשי)", C.contactName, (a, ctx) => primaryOf(a, ctx)?.full_name),
    phoneField("contact_phone", "טלפון", C.phone, (a, ctx) => primaryOf(a, ctx)?.phone || a.phone),
    emailField("contact_email", "מייל", C.email, (a, ctx) => primaryOf(a, ctx)?.email || a.email),
    statusField("paying", "לקוח משלם", C.paying, (a, ctx) => [isPaying(a, ctx) ? "משלם" : "לא משלם"], {
      direction: "to_monday",
      known: new Set(["משלם", "לא משלם"]),
    }),
  ],
  // עמודת base44 ומזהה Monday קודם. אחר כך ח.פ (ייחודי), ואז שם ייחודי (הצעה לקישור, צריך אישור).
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
