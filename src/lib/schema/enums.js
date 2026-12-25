// רשימות ה-enum הסגורות מה-DBML (restart_lecturers_center). מקור יחיד לאכיפה בשרת.
import { ENUM_NAMES, valuesOf } from "@/lib/enum-labels";

// המפתחות והסדר נגזרים מ-enum-labels.js (המקור היחיד לרשימות ולתוויות).
export const ENUMS = Object.fromEntries(ENUM_NAMES.map((name) => [name, valuesOf(name)]));

// 184 קודי ISO 639-1 — הרשימה הסגורה מ-iso639_1_codes.txt.
export const ISO_639_1 = new Set(
  (
    "aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el " +
    "en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it " +
    "iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt " +
    "my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ps pt qu rm rn ro ru rw sa sc sd se sg sh si sk " +
    "sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi " +
    "yo za zh zu"
  ).split(" ")
);

// שלבים שמותר לשבץ / להעדיף / לשלוח אליהם בקשה חדשה.
export const ELIGIBLE_STAGES = ["active"];
export const ANSWERED = ["available", "unavailable"];

// הטווח לפי טקסט של טווח, כמו האפשרויות בטופס הפנייה ("עד 49", "50-99", "200 ומעלה"). גם מקף ארוך ("50–99") מתקבל.
// טקסט אחר (למשל "עד 50" או "כ-80") — null: לא מנחשים טווח.
const RANGE_OF_TEXT = { "עד49": "0-49", "0-49": "0-49", "50-99": "50-99", "100-149": "100-149", "150-199": "150-199", "200ומעלה": "200+", "200+": "200+" };
export function attendeesRangeOfText(text) {
  const key = String(text ?? "").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, "");
  return RANGE_OF_TEXT[key] || null;
}

export function attendeesRangeFor(n) {
  if (n < 50) return "0-49";
  if (n < 100) return "50-99";
  if (n < 150) return "100-149";
  if (n < 200) return "150-199";
  return "200+";
}