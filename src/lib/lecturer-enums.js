// ערכי ה-enum של Lecturer לפי הסכמה: המפתח נשמר במסד, התווית בעברית מוצגת בממשק.

export const LECTURE_MODES = [
  { value: "frontal", label: "פרונטלי" },
  { value: "online", label: "מקוון" },
  { value: "hybrid", label: "היברידי" },
];

export const REGIONS = [
  { value: "jerusalem", label: "ירושלים" },
  { value: "safed", label: "צפת" },
  { value: "kinneret", label: "כנרת" },
  { value: "jezreel", label: "יזרעאל" },
  { value: "acre", label: "עכו" },
  { value: "golan", label: "גולן" },
  { value: "haifa", label: "חיפה" },
  { value: "hadera", label: "חדרה" },
  { value: "sharon", label: "השרון" },
  { value: "petah_tikva", label: "פתח תקווה" },
  { value: "ramla", label: "רמלה" },
  { value: "rehovot", label: "רחובות" },
  { value: "tel_aviv", label: "תל אביב" },
  { value: "ashkelon", label: "אשקלון" },
  { value: "beer_sheva", label: "באר שבע" },
  { value: "judea_samaria", label: "יהודה ושומרון" },
];

export const LANGUAGES = [
  { value: "he", label: "עברית" },
  { value: "ar", label: "ערבית" },
  { value: "en", label: "אנגלית" },
  { value: "ru", label: "רוסית" },
  { value: "am", label: "אמהרית" },
  { value: "fr", label: "צרפתית" },
  { value: "es", label: "ספרדית" },
];

export const INVOICE_TYPES = [
  { value: "exempt_dealer", label: "עוסק פטור" },
  { value: "licensed_dealer", label: "עוסק מורשה" },
  { value: "company", label: "חברה" },
];

export const LECTURER_STAGES = [
  { value: "new", label: "חדש" },
  { value: "awaiting_onboarding", label: "מחכה לקליטת מרצים" },
  { value: "in_training", label: "בהכשרה" },
  { value: "building_presentation", label: "עובדים על מצגת" },
  { value: "ready", label: "מוכן" },
  { value: "lecturer", label: "מרצה" },
  { value: "senior_lecturer", label: "מרצה בכיר" },
  { value: "inactive", label: "לא פעיל" },
];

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