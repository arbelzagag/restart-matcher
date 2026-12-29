// תיעוד הקשר עם הלקוח: סוגי פעילות, תוצאות ומצב הטיפול. מצבי הטיפול אינם חלק משלבי הפייפליין.
export const ACTIVITY_TYPES = [
  { key: "phone", label: "שיחת טלפון" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "אימייל" },
  { key: "internal_note", label: "הערה פנימית" },
];

export const OUTCOMES = [
  { key: "no_answer", label: "אין מענה" },
  { key: "in_progress", label: "בטיפול" },
  { key: "awaiting_client", label: "ממתין לתשובת לקוח" },
  // שתי תוצאות ישנות: לא מוצעות עוד בטופס, נשארות רק כדי להציג רשומות עבר.
  { key: "no_open_treatment", label: "אין טיפול פתוח", retired: true },
  { key: "no_change", label: "ללא שינוי במצב", retired: true },
  // שתי תוצאות שמוציאות את הפנייה מהלוח: נדחתה לתאריך מאוחר (מאגר ״לחזור אליהם״), או נסגרה כלא רלוונטית.
  { key: "come_back_later", label: "לחזור מאוחר יותר" },
  { key: "not_relevant", label: "לא רלוונטי" },
];
export const CLOSING_OUTCOMES = ["come_back_later", "not_relevant"];

export const labelOf = (list, key) => list.find((x) => x.key === key)?.label || "";

// הערה פנימית או ״ללא שינוי במצב״ אינן משנות את מצב הטיפול.
export const changesState = (a) => a.activity_type !== "internal_note" && !!a.outcome && a.outcome !== "no_change";

// הפעילויות ממוינות מהחדשה לישנה — המצב הנוכחי הוא של הפעילות האחרונה ששינתה אותו.
// מצבים ישנים שהוצאו מהטופס לא נחשבים מצב נוכחי — אז המצב נגזר משלב הפנייה.
const RETIRED = new Set(OUTCOMES.filter((o) => o.retired).map((o) => o.key));
export const currentStateOf = (activities) => activities.find((a) => changesState(a) && !RETIRED.has(a.outcome)) || null;

// מועד מעקב נשמר בשעון ישראל בלי אזור זמן: YYYY-MM-DDTHH:mm:00.
export const fmtNaive = (dt) => (dt ? `${dt.slice(8, 10)}/${dt.slice(5, 7)}/${dt.slice(0, 4)} · ${dt.slice(11, 16)}` : "");

// התאריך היום בשעון ישראל (YYYY-MM-DD) — מועדי מעקב נשמרים בשעון ישראל בלי אזור זמן.
export const israelToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

// מעקב מול הלקוח שהגיע זמנו: "overdue" (יום שעבר), "today" (היום), או null (עתידי / אין מעקב).
export function followupDue(at, now = new Date()) {
  if (!at) return null;
  const day = String(at).slice(0, 10);
  const today = israelToday(now);
  if (day < today) return "overdue";
  if (day === today) return "today";
  return null;
}
