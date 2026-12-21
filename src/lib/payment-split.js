// מפתח התשלומים: איך המחיר שהלקוח משלם מתחלק בין המרצה לעמותה.
// המפתח הקבוע חל על כל הרצאה. ניר יכול לשנות את התגמול למרצה בהזדמנות ספציפית בחלון השיבוץ,
// והשינוי נשמר רק להזדמנות הזו (בשדה lecturer_fee שלה). המפתח עצמו לא משתנה.
// לשינוי המפתח לכל ההרצאות — מעדכנים את המדרגות כאן, במקום אחד.
export const SPLIT_TIERS = [
  { upTo: 500, lecturerPct: 100, label: "עד 500 ₪" },
  { upTo: 3000, lecturerPct: 75, label: "מ־501 עד 3,000 ₪" },
  { upTo: Infinity, lecturerPct: 50, label: "מעל 3,000 ₪" },
];

const num = (v) => (v === "" || v == null ? NaN : Number(v));
const valid = (n) => Number.isFinite(n) && n >= 0;

// המדרגה של מחיר מסוים, או null כשאין מחיר תקין.
export function tierFor(price) {
  const p = num(price);
  if (!valid(p)) return null;
  return SPLIT_TIERS.find((t) => p <= t.upTo);
}

// תיאור המדרגה בשפה פשוטה: ״מ־501 עד 3,000 ₪: 75% למרצה, 25% לעמותה״.
export function tierText(tier) {
  if (!tier) return "";
  return tier.lecturerPct === 100
    ? `${tier.label}: הכל למרצה`
    : `${tier.label}: ${tier.lecturerPct}% למרצה, ${100 - tier.lecturerPct}% לעמותה`;
}

// התגמול למרצה לפי המפתח הקבוע, בשקלים שלמים.
export function defaultLecturerFee(price) {
  const tier = tierFor(price);
  return tier ? Math.round((num(price) * tier.lecturerPct) / 100) : null;
}

// החלוקה בפועל: לפי המפתח, או לפי סכום שניר קבע להזדמנות הזו.
export function splitOf(price, lecturerFee) {
  const p = num(price);
  if (!valid(p)) return null;
  const custom = lecturerFee != null && lecturerFee !== "" && valid(num(lecturerFee));
  const lecturer = custom ? num(lecturerFee) : defaultLecturerFee(p);
  const fallback = defaultLecturerFee(p);
  return {
    price: p,
    lecturer,
    association: p - lecturer,
    lecturerPct: p > 0 ? Math.round((lecturer / p) * 100) : 100,
    tier: tierFor(p),
    custom: custom && lecturer !== fallback,
  };
}

// בדיקת תגמול שהוזן ידנית. מחזירה הודעת שגיאה, או "" כשהכל תקין.
export function lecturerFeeError(price, lecturerFee) {
  if (lecturerFee === "" || lecturerFee == null) return "";
  const f = num(lecturerFee);
  if (!valid(f)) return "התגמול למרצה צריך להיות מספר חיובי";
  const p = num(price);
  if (valid(p) && f > p) return "התגמול למרצה לא יכול להיות גבוה מהמחיר ללקוח";
  return "";
}
