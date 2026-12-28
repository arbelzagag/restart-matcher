// סיבות ותשובות שנשמרות לדוחות: למה מרצה לא יכול, מי ביקש לשנות מועד, ואיזה סוג תשובה המרצה נתן.
// שתי רשימות הסיבות נערכות בהגדרות (AppSetting). במסד נשמר המפתח של הסיבה, כך ששינוי שם לא משנה דוחות ישנים,
// וסיבה שהוסרה מוסתרת (hidden) ולא נמחקת — הדוחות עדיין יודעים איך לקרוא לה.

export const OTHER = "other";
export const ERROR_FIX = "error_fix";

export const REASON_LISTS = {
  decline_reasons: {
    title: "למה מרצה לא יכול",
    help: "מוצג למרצה אחרי ״המועד לא מתאים לי״. לא חובה לענות.",
    defaults: [
      { key: "date_time", label: "התאריך או השעה לא מתאימים" },
      { key: "too_far", label: "רחוק מדי" },
      { key: "payment", label: "התשלום" },
      { key: "topic_audience", label: "הנושא או הקהל לא מתאימים" },
      { key: "personal", label: "סיבה אישית" },
      { key: OTHER, label: "אחר", fixed: true },
    ],
  },
  date_change_reasons: {
    title: "מי ביקש לשנות מועד",
    help: "חובה לבחור כשמשנים תאריך או שעה שכבר נקבעו. ״תיקון טעות״ לא נספר בדוח כשינוי מועד.",
    defaults: [
      { key: "client_asked", label: "הלקוח ביקש" },
      { key: "lecturer_asked", label: "המרצה ביקש" },
      { key: "org_asked", label: "העמותה ביקשה" },
      { key: ERROR_FIX, label: "תיקון טעות", fixed: true },
    ],
  },
};
export const REASON_KINDS = Object.keys(REASON_LISTS);

const MAX_ITEMS = 20;
const MAX_LABEL = 60;
const freshKey = (taken) => {
  let i = 1;
  while (taken.has(`r${i}`)) i += 1;
  return `r${i}`;
};

// רשימה שמורה → רשימה תקינה: מפתחות ייחודיים, שם לא ריק, והפריטים הקבועים (״אחר״, ״תיקון טעות״) תמיד קיימים וגלויים.
// פריט בלי מפתח (חדש מההגדרות) מקבל מפתח חדש. פריט קבוע מהברירת מחדל שאבד — חוזר.
export function sanitizeReasons(kind, saved) {
  const { defaults } = REASON_LISTS[kind];
  const fixed = new Map(defaults.filter((d) => d.fixed).map((d) => [d.key, d]));
  const source = Array.isArray(saved) && saved.length ? saved : defaults;
  const taken = new Set(source.map((x) => (typeof x?.key === "string" ? x.key : "")).filter(Boolean));
  const out = [];
  const seen = new Set();
  for (const x of source) {
    if (!x || typeof x.label !== "string" || !x.label.trim()) continue;
    let key = typeof x.key === "string" && /^[a-z0-9_]{1,32}$/.test(x.key) ? x.key : "";
    if (!key || seen.has(key)) { key = freshKey(new Set([...taken, ...seen])); taken.add(key); }
    seen.add(key);
    const isFixed = fixed.has(key);
    out.push({ key, label: x.label.trim().slice(0, MAX_LABEL), ...(isFixed ? { fixed: true } : {}), ...(x.hidden && !isFixed ? { hidden: true } : {}) });
  }
  for (const [key, d] of fixed) if (!seen.has(key)) out.push({ ...d });
  // הפריטים הקבועים תמיד בסוף, אחרי הסיבות שניר הגדיר.
  return [...out.filter((x) => !x.fixed), ...out.filter((x) => x.fixed)].slice(0, MAX_ITEMS + fixed.size);
}

export const activeReasons = (list) => list.filter((x) => !x.hidden);
export const reasonLabel = (list, key) => (key ? list.find((x) => x.key === key)?.label || "סיבה שהוסרה" : "");
export const isActiveReason = (list, key) => activeReasons(list).some((x) => x.key === key);

// ---------- סוג התשובה של המרצה ----------
// נקבע בכל תשובה (של המרצה או של ניר בשמו), ולא נמחק כשהבקשה מתבטלת או חוזרת ל״ממתינה״.
// before / rec — הבקשה לפני ואחרי השמירה. מחזיר null כשאין תשובה חדשה.
export function answerKindOf(before = {}, rec = {}) {
  const status = rec.availability_request_status;
  if (status === "available") return rec.proposed_datetime ? "available" : "interested";
  if (status !== "unavailable") return null;
  if (rec.alt_datetime) return "alt_proposed";
  if (before.availability_request_status === "available") return "withdrew";
  return "unavailable";
}

// ---------- שינוי מועד ----------
// שינוי של תאריך או שעה שכבר נקבעו (לא הקביעה הראשונה). before / after: { date, time }.
export function isDateChange(before = {}, after = {}) {
  const had = !!(before.date || before.time);
  if (!had) return false;
  return (before.date || "") !== (after.date || "") || (before.time || "") !== (after.time || "");
}
