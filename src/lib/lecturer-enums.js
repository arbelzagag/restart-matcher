// ערכי ה-enum של Lecturer לפי הסכמה: המפתח נשמר במסד, התווית בעברית מוצגת בממשק.

import { optionsOf } from "@/lib/enum-labels";

// התוויות מגיעות מ-enum-labels.js (מקור יחיד); כאן רק הצורה {value, label} שהמסכים משתמשים בה.
const opts = (name) => optionsOf(name).map(({ value, label }) => ({ value, label }));

export const LECTURE_MODES = opts("lecture_mode");

export const REGIONS = opts("region");

export const LANGUAGES = [
  { value: "he", label: "עברית" },
  { value: "ar", label: "ערבית" },
  { value: "en", label: "אנגלית" },
  { value: "ru", label: "רוסית" },
  { value: "am", label: "אמהרית" },
  { value: "fr", label: "צרפתית" },
  { value: "es", label: "ספרדית" },
];

export const INVOICE_TYPES = opts("invoice_type");

export const LECTURER_STAGES = opts("lecturer_stage");

// מקבל מפתח או תווית ומחזיר מפתח תקין (או null).
export function toKey(list, v) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const hit = list.find((o) => o.value === s || o.label === s);
  return hit ? hit.value : null;
}

export function toLabel(list, v) {
  return list.find((o) => o.value === v)?.label || v || "";
}

export const toKeys = (list, arr) =>
  [...new Set((arr || []).map((v) => toKey(list, v)).filter(Boolean))];

// כמו toKeys, אבל ערך לא מוכר נשאר כמו שהוא — כדי שהשרת ידחה אותו עם הודעה ברורה.
export const toKeysStrict = (list, arr) =>
  [...new Set((arr || []).map((v) => toKey(list, v) ?? String(v ?? "").trim()).filter(Boolean))];

export const toLabels = (list, arr) => (arr || []).map((v) => toLabel(list, v));