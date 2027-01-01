// מפתח התשלומים: איך המחיר שהלקוח משלם מתחלק בין המרצה לעמותה.
// המפתח הקבוע חל על כל הרצאה, ונערך במסך ״הגדרות״ (נשמר ב-AppSetting). SPLIT_TIERS — ברירת המחדל.
// ניר יכול לשנות את התגמול למרצה בהזדמנות ספציפית בחלון השיבוץ, והשינוי נשמר רק להזדמנות הזו
// (בשדה lecturer_fee שלה). המפתח עצמו לא משתנה.
// מדרגה: upTo — הגבול העליון בשקלים (כולל); למדרגה האחרונה אין גבול (Infinity). lecturerPct — האחוז למרצה.
export const SPLIT_TIERS = [
  { upTo: 500, lecturerPct: 100 },
  { upTo: 3000, lecturerPct: 75 },
  { upTo: Infinity, lecturerPct: 50 },
];
export const MAX_TIERS = 6;

const num = (v) => (v === "" || v == null ? NaN : Number(v));
const valid = (n) => Number.isFinite(n) && n >= 0;
const ils = (n) => `${Number(n).toLocaleString("en-US")} ₪`;

// בדיקת מפתח שנערך. מחזירה הודעת שגיאה, או "" כשהמפתח תקין.
export function tiersError(tiers) {
  if (!Array.isArray(tiers) || tiers.length < 1) return "צריך לפחות מדרגה אחת";
  if (tiers.length > MAX_TIERS) return `אפשר עד ${MAX_TIERS} מדרגות`;
  for (let i = 0; i < tiers.length; i += 1) {
    const t = tiers[i];
    const pct = num(t.lecturerPct);
    if (!Number.isInteger(pct) || pct < 0 || pct > 100) return `מדרגה ${i + 1}: האחוז למרצה צריך להיות מספר שלם בין 0 ל-100`;
    if (i === tiers.length - 1) continue;
    const up = num(t.upTo);
    if (!Number.isInteger(up) || up <= 0) return `מדרגה ${i + 1}: הגבול העליון צריך להיות מספר שלם וחיובי`;
    if (i > 0 && up <= num(tiers[i - 1].upTo)) return `מדרגה ${i + 1}: הגבול צריך להיות גבוה מהמדרגה הקודמת`;
  }
  return "";
}

// מפתח מהמסד (המדרגה האחרונה נשמרת בלי גבול) → מפתח לעבודה. מפתח פגום — ברירת המחדל.
export function tiersFromStored(stored) {
  if (!Array.isArray(stored) || !stored.length) return SPLIT_TIERS;
  const tiers = stored.map((t, i) => ({
    upTo: i === stored.length - 1 ? Infinity : num(t.up_to ?? t.upTo),
    lecturerPct: num(t.lecturer_pct ?? t.lecturerPct),
  }));
  return tiersError(tiers) ? SPLIT_TIERS : tiers;
}

export const tiersToStored = (tiers) =>
  tiers.map((t, i) => ({ up_to: i === tiers.length - 1 ? null : num(t.upTo), lecturer_pct: num(t.lecturerPct) }));

// המדרגה של מחיר מסוים, או null כשאין מחיר תקין.
export function tierFor(price, tiers = SPLIT_TIERS) {
  const p = num(price);
  if (!valid(p)) return null;
  return tiers.find((t) => p <= t.upTo) || tiers[tiers.length - 1];
}

// טווח המדרגה במילים: ״עד 500 ₪״, ״מ־501 עד 3,000 ₪״, ״מעל 3,000 ₪״.
export function tierRange(tier, tiers = SPLIT_TIERS) {
  const i = tiers.indexOf(tier);
  if (i < 0) return "";
  if (tiers.length === 1) return "כל מחיר";
  const prev = i > 0 ? tiers[i - 1].upTo : null;
  if (i === tiers.length - 1) return `מעל ${ils(prev)}`;
  if (prev == null) return `עד ${ils(tier.upTo)}`;
  return `מ־${Number(prev + 1).toLocaleString("en-US")} עד ${ils(tier.upTo)}`;
}

// תיאור המדרגה בשפה פשוטה: ״מ־501 עד 3,000 ₪: 75% למרצה, 25% לעמותה״.
export function tierText(tier, tiers = SPLIT_TIERS) {
  if (!tier) return "";
  const share = tier.lecturerPct === 100 ? "הכל למרצה"
    : tier.lecturerPct === 0 ? "הכל לעמותה"
    : `${tier.lecturerPct}% למרצה, ${100 - tier.lecturerPct}% לעמותה`;
  return `${tierRange(tier, tiers)}: ${share}`;
}

// התגמול למרצה לפי המפתח הקבוע, בשקלים שלמים.
export function defaultLecturerFee(price, tiers = SPLIT_TIERS) {
  const tier = tierFor(price, tiers);
  return tier ? Math.round((num(price) * tier.lecturerPct) / 100) : null;
}

// החלוקה בפועל: לפי המפתח, או לפי סכום שניר קבע להזדמנות הזו.
export function splitOf(price, lecturerFee, tiers = SPLIT_TIERS) {
  const p = num(price);
  if (!valid(p)) return null;
  const custom = lecturerFee != null && lecturerFee !== "" && valid(num(lecturerFee));
  const fallback = defaultLecturerFee(p, tiers);
  const lecturer = custom ? num(lecturerFee) : fallback;
  return {
    price: p,
    lecturer,
    association: p - lecturer,
    lecturerPct: p > 0 ? Math.round((lecturer / p) * 100) : 100,
    tier: tierFor(p, tiers),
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

// התגמול שיישמר למרצה בשיבוץ. הרצאה בהתנדבות — בלי תגמול. יש מחיר — הסכום שניר קבע, או לפי המפתח הקבוע.
// אין מחיר (״ללא חיוב ללקוח״) — רק סכום שניר הזין; אחרת נשאר השכר שהוצע בבקשת הזמינות.
export function lecturerFeeFor(opp, requested, tiers) {
  if (opp.is_volunteer === true) return {};
  const err = lecturerFeeError(opp.quoted_amount, requested);
  if (err) return { error: err };
  if (requested != null) return { value: requested };
  if (opp.quoted_amount != null) return { value: defaultLecturerFee(opp.quoted_amount, tiers) };
  return {};
}
