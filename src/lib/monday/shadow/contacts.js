// ── בורד "אנשי קשר test_sync" מול אנשי הקשר ב-Base44 (הוחלט 25.12). ──
// כל איש קשר — פריט אחד. פרטי איש הקשר בשני הכיוונים. "לקוח" — הלקוח העכשווי של איש הקשר, רק מ-Base44 ל-Monday.
// איש קשר נפתח רק ב-Base44 (שם נקבע השיוך ללקוח): פריט שקיים רק ב-Monday לא פותח רשומה.
import { CONTACTS_BOARD } from "@/lib/monday/contacts-board";
import { emailField, enumField, nameField, phoneField, relationField, textField } from "@/lib/monday/shadow/columns";
import { runShadow } from "@/lib/monday/shadow/engine";
import { emailKey, nameKey } from "@/lib/monday/shadow/values";

export const CONTACT_COLUMNS = CONTACTS_BOARD.columns;
const C = CONTACT_COLUMNS;
export const CONTACT_COLUMN_IDS = Object.values(C).filter(Boolean);
export const CONTACT_LABEL_COLUMNS = [C.jobTitle, C.status].filter(Boolean);

// הלקוח העכשווי של איש קשר: ctx.accountOfContact (איש קשר ← מזהה לקוח). לאיש קשר יש לקוח עכשווי אחד לכל היותר (כלל ב-Base44).
export const currentAccountId = (c, ctx) => ctx?.accountOfContact?.get(String(c.id)) || null;
const accountName = (c, ctx) => ctx?.accounts?.get(String(currentAccountId(c, ctx)))?.account_name || null;

const mondayEmail = (m) => emailKey(m.values.email?.value) || null;

export const CONTACTS_SPEC = {
  key: "contacts",
  route: "contacts",
  linkColumn: C.link,
  // monday_item_id של איש קשר לא שייך לבורד הזה (אם בכלל) — לא משמש להתאמה.
  mondayIdMatch: false,
  nameOf: (c) => c.full_name,
  fields: [
    nameField("full_name", "שם", (c) => c.full_name),
    // clearMonday (החלטה 21): נמחק ב-Base44 ← נמחק גם ב-Monday, רק ערך שסונכרן.
    phoneField("phone", "טלפון", C.phone, (c) => c.phone, { clearMonday: true }),
    emailField("email", "מייל", C.email, (c) => c.email, { clearMonday: true }),
    enumField("job_title", "תפקיד בחברה", C.jobTitle, "job_title", (c) => c.job_title, { clearMonday: true }),
    textField("department", "תפקיד (חופשי)", C.department, (c) => c.department, { clearMonday: true }),
    enumField("contact_status", "סטטוס איש קשר", C.status, "contact_status", (c) => c.contact_status, { clearMonday: true }),
    // בדחיפה: הפריט בבורד הלקוחות שעמודת base44 שלו מצביעה על הלקוח העכשווי (לפי מזהה, לא לפי שם).
    relationField("account", "לקוח", C.customer, accountName, {
      relationBoard: "customers",
      pushValue: (c, ctx) => currentAccountId(c, ctx),
    }),
  ],
  // עמודת base44 קודם. מייל ושם — הצעה לקישור בלבד (מייל של איש קשר לא ייחודי ב-Base44).
  matchers: [
    { key: "email", strong: false, item: mondayEmail, record: (c) => emailKey(c.email) || null },
    { key: "name", strong: false, item: (m) => m.name, record: (c) => nameKey(c.full_name) || null },
  ],
  createRule: () => ({ missing: [], blocked: "contact_needs_base44" }),
  notes: [
    "\"לקוח\": הלקוח העכשווי של איש הקשר ב-Base44. נקבע רק ב-Base44.",
    "פריט שקיים רק ב-Monday לא פותח איש קשר: איש קשר נפתח ב-Base44, עם השיוך ללקוח.",
  ],
};

export const contactsShadow = ({ items, contacts, ctx }) => runShadow({ spec: CONTACTS_SPEC, items, records: contacts, ctx });
