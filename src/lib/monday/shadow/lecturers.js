// ── כלי פיתוח: דוח צל לבורד המרצים. קריאה בלבד — מחשב מה הסנכרון היה עושה, בלי לכתוב. ──
// הכללים הם ההחלטות במסמך: שלב מרצה לפי החלטה 3, שדות חובה ליצירה ב-Base44 (שם ומייל),
// Base44 קובע כשיש סתירה, ותווית מושבתת נקראת כריקה.
import { emailField, nameField, phoneField, statusField } from "@/lib/monday/shadow/columns";
import { runShadow } from "@/lib/monday/shadow/engine";
import { blank, emailKey, labelSets, nameKey, readText, toE164 } from "@/lib/monday/shadow/values";
import { bankText } from "@/lib/monday/sync/bank-text";

export const LECTURER_COLUMNS = {
  stage: "color_mm1ag645",
  email: "email_mm15yz7y",
  phone: "phonevwhqmkrh",
  link: "link_mma9y5ft",
  bank: "text_mm15z74",
};
export const LECTURER_COLUMN_IDS = Object.values(LECTURER_COLUMNS);

// החלטה 3: שלב ב-Base44 ← התוויות שמתאימות לו. הראשונה נכתבת ב-Monday.
// "עובדים על מצגת + הרחבת הרצאה" נקרא כבקליטה, ולכן הוא לא הבדל.
export const STAGE_LABELS = {
  active: ["מוכן"],
  onboarding: ["מחכה לקליטת מרצים", "עובדים על מצגת + הרחבת הרצאה"],
  inactive: ["לא פעיל"],
};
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
    emailField("email", "מייל", LECTURER_COLUMNS.email, (r) => r.email),
    phoneField("phone", "טלפון", LECTURER_COLUMNS.phone, (r) => r.phone),
    statusField("lecturer_stage", "שלב", LECTURER_COLUMNS.stage, (r) => STAGE_LABELS[r.lecturer_stage] || [], {
      known: KNOWN,
      shownOf: (r) => STAGE_HE[r.lecturer_stage] || r.lecturer_stage || null,
    }),
    // החלטה 7: פרטי הבנק נדחפים מ-Base44 ל-Monday, ורק המרצה משנה אותם. נכתבים רק כשהמרצה מילא או שינה ב-Base44,
    // ולא נמחקים ב-Monday כש-Base44 ריק (keepMonday). מוצג רק אם מולא בכל צד: התוכן לא נקרא לדוח
    // (ב-Base44 השרת מחזיר רק bank_filled). לכן שינוי בפרטים שמולאו בשני הצדדים לא נראה בדוח.
    // בסנכרון (28.12): "זהה" = מולא בשני הצדדים, ושינוי ב-Base44 מזוהה לפי טביעה (bankSigs, מהשרת בלבד) מול הזיכרון
    // של מה שנכתב (pushOnChange, sync/plan). ערך שונה ב-Monday שלא נכתב מכאן לא נדרס, עד שהמרצה משנה את הפרטים.
    {
      field: "bank_details",
      label: "פרטי חשבון בנק (רק אם מולא)",
      col: LECTURER_COLUMNS.bank,
      type: "text",
      direction: "to_monday",
      keepMonday: true,
      pushOnChange: true,
      // בדחיפה: השורה עצמה, מהרשומה המלאה שנקראת בשרת בלבד (הדוח רואה רק "מולא").
      pushValue: (r) => bankText(r),
      read: (m) => (readText(m.cols[LECTURER_COLUMNS.bank]).value ? { value: "מולא", shown: "מולא" } : { value: null, shown: null }),
      // הערך להשוואה: הטביעה כשהיא זמינה (בסנכרון, בשרת), אחרת "מולא". המוצג תמיד "מולא".
      base44: (r, ctx) => (r.bank_filled ? { value: ctx?.bankSigs?.get(String(r.id)) || "מולא", shown: "מולא" } : { value: null, shown: null }),
      same: (m, b) => blank(m) === blank(b),
    },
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

export function lecturersShadow({ items, lecturers, stageColumn }) {
  const labels = new Map(stageColumn ? [[LECTURER_COLUMNS.stage, labelSets(stageColumn)]] : []);
  const report = runShadow({ spec: LECTURERS_SPEC, items, records: lecturers, ctx: { labels } });
  const stage = labels.get(LECTURER_COLUMNS.stage);
  return { ...report, stageLabels: stage ? { active: [...stage.active], inactive: [...stage.inactive] } : null };
}
