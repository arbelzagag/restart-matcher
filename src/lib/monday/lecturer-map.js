// מיפוי בין רשומת המרצה במערכת לבין העמודות בבורד המרצים במאנדי.
// מסונכרנים רק פרטי הזהות. פרטי בנק, עלויות, קבצים והערות פנימיות נשארים במערכת בלבד.
import { normalizePhone, isE164, emailError } from "@/lib/schema/fields";

export const COLUMNS = {
  name: "name",
  stage: "color_mm1ag645",
  email: "email_mm15yz7y",
  phone: "phonevwhqmkrh",
};

export const SYNCED_FIELDS = ["full_name", "email", "phone", "lecturer_stage"];

// שלב המרצה במערכת ↔ התווית בעמודת «שלב מרצה».
// «לא פעיל» לא קיימת בבורד מראש — היא נוספת לעמודה בפעם הראשונה שנכתבת (create_labels_if_missing).
export const STAGE_LABELS = {
  active: "מוכן",
  onboarding: "מחכה לקליטת מרצים",
  inactive: "לא פעיל",
};

// «עובדים על מצגת + הרחבת הרצאה» הוא שלב עבודה — נקרא במערכת כמרצה בתהליך קליטה.
// ההשוואה בלי רווחים, כך ש״+הרחבת״ ו״+ הרחבת״ (וכל רווח כפול) הם אותה תווית.
const labelKey = (v) => String(v ?? "").replace(/\s+/g, "");
const STAGE_OF_LABEL = new Map([
  ["מוכן", "active"],
  ["מחכה לקליטת מרצים", "onboarding"],
  ["עובדים על מצגת + הרחבת הרצאה", "onboarding"],
  ["לא פעיל", "inactive"],
].map(([label, stage]) => [labelKey(label), stage]));

// טלפון מהבורד (527310000 · 972503635666 · +972503635666) → E.164, או null אם אינו תקין.
export function appPhone(value) {
  let digits = String(value ?? "").replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (!digits) return null;
  if (digits.startsWith("972")) digits = digits.slice(3);
  if (/^5\d{8}$/.test(digits)) digits = `0${digits}`;
  const phone = normalizePhone(digits);
  return isE164(phone) ? phone : null;
}

export const mondayPhone = (value) => String(value ?? "").replace(/^\+/, "");

export function columnsFromLecturer(lecturer) {
  const values = {};
  if (lecturer.full_name) values.name = lecturer.full_name;
  if (lecturer.email) values[COLUMNS.email] = { email: lecturer.email, text: lecturer.email };
  if (lecturer.phone) values[COLUMNS.phone] = { phone: mondayPhone(lecturer.phone), countryShortName: "IL" };
  const label = STAGE_LABELS[lecturer.lecturer_stage];
  if (label) values[COLUMNS.stage] = { label };
  return values;
}

// ערכי הפריט מהבורד. ערך ריק בבורד אינו מוחק נתון קיים במערכת.
export function patchFromItem(item) {
  const byId = Object.fromEntries((item.column_values || []).map((column) => [column.id, column.text]));
  const patch = {};
  const name = String(item.name || "").trim();
  if (name) patch.full_name = name;
  // אימייל לא תקין בבורד (למשל שתי כתובות בתא אחד) מדולג — הוא לא מונע קישור של הפריט.
  const email = String(byId[COLUMNS.email] || "").trim();
  if (email && !emailError(email)) patch.email = email;
  const phone = appPhone(byId[COLUMNS.phone]);
  if (phone) patch.phone = phone;
  const stage = STAGE_OF_LABEL.get(labelKey(byId[COLUMNS.stage]));
  if (stage) patch.lecturer_stage = stage;
  return patch;
}