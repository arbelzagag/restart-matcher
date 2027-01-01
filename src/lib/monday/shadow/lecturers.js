// ── כלי פיתוח: דוח צל לבורד המרצים. קריאה בלבד — מחשב מה הסנכרון היה עושה, בלי לכתוב. ──
// הכללים הם ההחלטות במסמך: שלב מרצה לפי החלטה 3, שדות חובה ליצירה ב-Base44 (שם ומייל),
// Base44 קובע כשיש סתירה, ותווית מושבתת נקראת כריקה.
import { emailField, multiField, nameField, phoneField, statusField, textField } from "@/lib/monday/shadow/columns";
import { labelOf, valuesOf } from "@/lib/enum-labels";
import { LANGUAGES } from "@/lib/lecturer-enums";
import { runShadow } from "@/lib/monday/shadow/engine";
import { emailKey, labelSets, nameKey, readText, toE164 } from "@/lib/monday/shadow/values";
import { bankText } from "@/lib/monday/sync/bank-text";

export const LECTURER_COLUMNS = {
  stage: "color_mm1ag645",
  email: "email_mm15yz7y",
  phone: "phonevwhqmkrh",
  link: "link_mma9y5ft",
  bank: "text_mm15z74",
  // כלל 8 (אושר 28.12): עמודות חדשות, רק מ-Base44.
  invoice: "text_mmaf3yv7",
  modes: "dropdown_mmaf2ddk",
  languages: "dropdown_mmaf6dgg",
  regions: "dropdown_mmafp88m",
};
export const LECTURER_LABEL_COLUMNS = [LECTURER_COLUMNS.stage, LECTURER_COLUMNS.modes, LECTURER_COLUMNS.languages, LECTURER_COLUMNS.regions];
export const LECTURER_COLUMN_IDS = Object.values(LECTURER_COLUMNS);

// החלטה 3: שלב ב-Base44 ← התוויות שמתאימות לו. הראשונה נכתבת ב-Monday.
// "עובדים על מצגת + הרחבת הרצאה" נקרא כבקליטה, ולכן הוא לא הבדל.
export const STAGE_LABELS = {
  active: ["מוכן"],
  onboarding: ["מחכה לקליטת מרצים", "עובדים על מצגת + הרחבת הרצאה"],
  inactive: ["לא פעיל"],
};
// "פרטי חשבונית": סוג עוסק · שם לחשבונית · מספר עוסק, מפרופיל המרצה. בלי אף אחד מהם — ריק.
export const invoiceText = (r) => {
  const parts = [r.invoice_type ? labelOf("invoice_type", r.invoice_type) : null, r.invoice_name, r.business_id].map((x) => String(x ?? "").trim()).filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
};
const enumSet = (name) => () => new Set(valuesOf(name).map((v) => labelOf(name, v)));
const LANG_LABEL = Object.fromEntries(LANGUAGES.map((l) => [l.value, l.label]));
const STAGE_HE = { active: "פעיל", onboarding: "בקליטה", inactive: "לא פעיל" };
const KNOWN = new Set(Object.values(STAGE_LABELS).flat());

const mondayEmail = (m) => emailKey(m.values.email?.value) || null;
// ייחודיות מרצה (המסמך): המייל הוא המפתח בשני הצדדים. התאמה לפי טלפון או שם היא תמיד רק הצעה לקישור,
// גם כשבאחד הצדדים אין מייל: מרצה בלי מייל לא מותאם אוטומטית.

export const LECTURERS_SPEC = {
  key: "lecturers",
  route: "lecturers",
  linkColumn: LECTURER_COLUMNS.link,
  nameOf: (r) => nameKey(r.full_name),
  fields: [
    nameField("full_name", "שם", (r) => r.full_name),
    // החלטה 9: המייל קובע מי נכנס לפרופיל המרצה, ולכן משתנה רק ב-Base44. עריכה ב-Monday מוחזרת; בלי מייל ב-Base44 — לא נמחק ב-Monday.
    emailField("email", "מייל", LECTURER_COLUMNS.email, (r) => r.email, { direction: "to_monday", keepMonday: true }),
    // clearMonday (החלטה 21): נמחק ב-Base44 ← נמחק גם ב-Monday, רק ערך שסונכרן.
    phoneField("phone", "טלפון", LECTURER_COLUMNS.phone, (r) => r.phone, { clearMonday: true }),
    // שלב 2: לשלב יש לוגיקה ב-Base44 (סגירת בקשות, הרצאות בסיכון, מי ניתן לשיבוץ) — Base44 קובע, עריכה ב-Monday מוחזרת.
    statusField("lecturer_stage", "שלב", LECTURER_COLUMNS.stage, (r) => STAGE_LABELS[r.lecturer_stage] || [], {
      direction: "to_monday",
      known: KNOWN,
      shownOf: (r) => STAGE_HE[r.lecturer_stage] || r.lecturer_stage || null,
    }),
    // החלטה 7 (עודכנה 28.12): פרטי הבנק נקבעים ב-Base44 בלבד, ורק המרצה משנה אותם. Base44 גובר תמיד (enforce):
    // העמודה ב-Monday זהה לשורה מ-Base44 — עריכה ידנית שם מוחזרת בסנכרון הבא, וכש-Base44 ריק היא מתרוקנת.
    // ההשוואה היא של התוכן, לפי טביעות שמחושבות בשרת בלבד (bankSigs, mondayBankSigs — ראו reports.server).
    // בדוח הצל (שחוזר לדפדפן) אין טביעות: מוצג רק אם מולא, ולכן תוכן שונה בשני צדדים מלאים לא נראה שם.
    {
      field: "bank_details",
      label: "פרטי חשבון בנק (רק אם מולא)",
      col: LECTURER_COLUMNS.bank,
      type: "text",
      direction: "to_monday",
      enforce: true,
      // בדחיפה: השורה עצמה, מהרשומה המלאה שנקראת בשרת בלבד (הדוח רואה רק "מולא").
      pushValue: (r) => bankText(r),
      // הערך להשוואה: הטביעה כשהיא זמינה (בסנכרון, בשרת), אחרת "מולא". המוצג תמיד "מולא".
      read: (m, ctx) => (readText(m.cols[LECTURER_COLUMNS.bank]).value ? { value: ctx?.mondayBankSigs?.get(m.id) || "מולא", shown: "מולא" } : { value: null, shown: null }),
      base44: (r, ctx) => (r.bank_filled ? { value: ctx?.bankSigs?.get(String(r.id)) || "מולא", shown: "מולא" } : { value: null, shown: null }),
    },
    // כלל 8: "פרטי חשבונית" — כמו הבנק, Base44 גובר תמיד: עריכה ב-Monday מוחזרת, וכש-Base44 ריק העמודה מתרוקנת.
    { ...textField("invoice_details", "פרטי חשבונית", LECTURER_COLUMNS.invoice, invoiceText), direction: "to_monday", enforce: true },
    // כלל 8: אזורים, שפות ואופני הרצאה — רק מ-Base44. עריכה ב-Monday מוחזרת; מחיקה ב-Base44 מוחקת (רק ערך שסונכרן).
    multiField("lecture_modes", "אופני ההרצאה", LECTURER_COLUMNS.modes, (r) => (r.lecture_modes || []).map((k) => labelOf("lecture_mode", k)), enumSet("lecture_mode"), { direction: "to_monday", clearMonday: true }),
    multiField("languages", "שפות", LECTURER_COLUMNS.languages, (r) => (r.languages || []).map((k) => LANG_LABEL[k] || k), () => new Set(Object.values(LANG_LABEL)), { direction: "to_monday", clearMonday: true }),
    multiField("regions", "אזורים", LECTURER_COLUMNS.regions, (r) => (r.regions || []).map((k) => labelOf("region", k)), enumSet("region"), { direction: "to_monday", clearMonday: true }),
  ],
  // סדר ההתאמה אחרי עמודת base44 ומזהה Monday: מייל, טלפון, שם ייחודי.
  matchers: [
    { key: "email", strong: true, item: mondayEmail, record: (r) => emailKey(r.email) || null },
    { key: "phone", strong: false, item: (m) => m.values.phone?.value || null, record: (r) => toE164(r.phone) || null },
    { key: "name", strong: false, item: (m) => m.name, record: (r) => nameKey(r.full_name) || null },
  ],
  // רק ב-Monday: נוצר מרצה ב-Base44 רק עם שם ומייל תקין.
  createRule: (m) => ({ missing: [!m.name && "full_name", !m.values.email?.value && "email"].filter(Boolean) }),
};

// columns (לא חובה): עמודות הבורד מהמבנה — התוויות של השלב ושל עמודות ה-dropdown. stageColumn: הדרך הישנה, רק השלב.
export function lecturersShadow({ items, lecturers, stageColumn, columns = null }) {
  const cols = columns || (stageColumn ? [stageColumn] : []);
  const labels = new Map(cols.filter((c) => LECTURER_LABEL_COLUMNS.includes(c.id)).map((c) => [c.id, labelSets(c)]));
  const report = runShadow({ spec: LECTURERS_SPEC, items, records: lecturers, ctx: { labels } });
  const stage = labels.get(LECTURER_COLUMNS.stage);
  return { ...report, stageLabels: stage ? { active: [...stage.active], inactive: [...stage.inactive] } : null };
}
