// תצוגת הלוח הראשי: מיון לכל תת־קטגוריה, חלוקה פנימית לקבוצות ושורות המידע בכרטיס. תצוגה בלבד — אין כאן לוגיקה עסקית.
import { followupDue } from "@/lib/customer-activity";
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { formFromView, missingOf, excludedOf } from "@/lib/inquiry";
import { responseGroupOf, isOpenDate } from "@/lib/response-groups";
import { hasPriceDecision } from "@/lib/assign-gate";

export const RECENT_DAYS = 30;

// אותה הגדרת דחיפות שמשמשת את סרגל הסינון — מוצגת גם כחיווי קטן בכרטיס.
export const URGENT_DAYS = 14;
// הרצאה מתוכננת כבר שובצה — אינה מסומנת כדחופה.
export const isUrgentCard = (o) => o.boardState === "open" && o.status !== "אושרה" && daysUntil(o.date) <= URGENT_DAYS;
// הסיבה לדחיפות, בקצרה — מתוך אותו נתון (מועד ההרצאה).
export function urgencyText(o) {
  const d = daysUntil(o.date);
  return d < 0 ? "המועד עבר" : d === 0 ? "ההרצאה היום" : d === 1 ? "ההרצאה מחר" : `נותרו ${d} ימים`;
}

const fmtDate = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const byDate = (a, b) => (a.date || "9999").localeCompare(b.date || "9999");
const byAge = (a, b) => String(a.createdDate || "").localeCompare(String(b.createdDate || ""));
const nirFirst = (a, b) => Number(!!nextActionOf(b)?.needsNir) - Number(!!nextActionOf(a)?.needsNir);

// פנייה חדשה: לפי ותק (הוותיקה קודם). בירור: דורשות טיפול קודם, ואז ותק. התאמה ומתוכננות: מועד קרוב קודם.
export const LANE_SORT = {
  "חדשה": byAge,
  "פרטים אושרו": (a, b) => nirFirst(a, b) || byAge(a, b),
  "ממתין לתשובות": byDate,
  "מרצה נבחר": byDate,
  "אושרה": byDate,
};

// התקיימו לאחרונה: טווח הימים הנבחר (ברירת מחדל 30; 0 = בלי הגבלה), מהחדשה לישנה.
export function recentDone(items, days = RECENT_DAYS) {
  if (!days) return [...items].sort((a, b) => byDate(b, a));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  return items.filter((o) => (o.date || o.executionDate || "") >= since).sort((a, b) => byDate(b, a));
}

// מועד בלי אזור זמן נשמר כ-UTC.
const toTime = (s) => Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);
const fmtDay = (t) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).format(t);
const dayIL = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(t);
// ימים קלנדריים (שעון ישראל) מאז השליחה: 0 = נשלחה היום.
const daysSince = (t) => Math.round((Date.parse(dayIL(Date.now())) - Date.parse(dayIL(t))) / 864e5);

// מועדי השליחה של בקשות הזמינות הפעילות שעדיין ממתינות לתשובה. בקשה שנענתה, בוטלה או שהיא טיוטה — אינה נכללת.
const pendingSentTimes = (o) =>
  (o.invited || [])
    .filter((r) => r.sendStatus !== "draft" && r.status === "pending" && r.sentAt)
    .map((r) => toTime(r.sentAt))
    .filter(Number.isFinite);
// משך ההמתנה של הפנייה = הבקשה הממתינה הארוכה ביותר. null כשאין בקשות ממתינות.
export function maxWaitOf(o) {
  const times = pendingSentTimes(o);
  return times.length ? daysSince(Math.min(...times)) : null;
}

// מעקב שנקבע בתיעוד הטיפול: מתי חוזרים ללקוח. המועד נשמר בשעון ישראל בלי אזור זמן, ולכן משווים לפי יום קלנדרי בישראל.
// אפור = בעתיד, כחול = היום, ענבר = עבר המועד. בלי מעקב — null.
export function followupOf(o) {
  if (!o.followupAt) return null;
  const at = String(o.followupAt);
  const diff = Math.round((Date.parse(at.slice(0, 10)) - Date.parse(dayIL(Date.now()))) / 864e5);
  if (!Number.isFinite(diff)) return null;
  const what = o.followupAction ? `${o.followupAction} · ` : "";
  if (diff < 0) return { tone: "pending", due: true, text: `מעקב: ${what}עבר ${daysText(-diff)}` };
  if (diff === 0) return { tone: "action", due: true, text: `מעקב: ${what}היום ${at.slice(11, 16)}` };
  return { tone: "neutral", due: false, text: `מעקב: ${what}${diff === 1 ? "מחר" : fmtDate(at)}` };
}
export const isFollowupDue = (o) => !!followupOf(o)?.due;

// מתי התקבלה הפנייה, במילים: היום · אתמול · לפני 4 ימים.
export function ageText(createdDate) {
  const t = createdDate ? toTime(String(createdDate)) : NaN;
  if (!Number.isFinite(t)) return null;
  const d = daysSince(t);
  return d <= 0 ? "היום" : d === 1 ? "אתמול" : d === 2 ? "לפני יומיים" : `לפני ${d} ימים`;
}

const daysText = (d) => (d === 1 ? "יום אחד" : `${d} ימים`);

// מתי נשלחה בקשת זמינות — לשורה הקטנה בחלונית ״ממתינים״. late = ממתינה 3 ימים ומעלה (אותו סף של ״ממתינות 3 ימים ומעלה״).
export function sentNote(sentAt) {
  const t = sentAt ? toTime(String(sentAt)) : NaN;
  if (!Number.isFinite(t)) return null;
  const d = daysSince(t);
  if (d <= 0) return { text: "נשלח היום", late: false };
  return { text: `נשלח ${fmtDay(t).slice(0, 5)} · לפני ${daysText(d)}`, late: d >= 3 };
}
function waitText(waits) {
  const max = Math.max(...waits);
  if (waits.some((d) => d !== max)) return `זמן המתנה מרבי: ${daysText(max)}`;
  if (max <= 0) return waits.length === 1 ? "בקשת הזמינות נשלחה היום" : "בקשות הזמינות נשלחו היום";
  return max === 1 ? "ממתינים לתשובה יום אחד" : `ממתינים לתשובה כבר ${max} ימים`;
}

// ---- חלוקה פנימית בתוך תת־קטגוריה: כל פנייה בקבוצה אחת בלבד, והמיון הקיים נשמר בתוך כל קבוצה ----
function partition(items, buckets, valueOf) {
  const groups = buckets.map((b) => ({ key: b.key, label: b.label, items: [] }));
  items.forEach((o) => {
    const v = valueOf(o);
    groups[buckets.findIndex((b) => b.test(v))].items.push(o);
  });
  return groups.filter((g) => g.items.length);
}

// מתוכננת: לפי קרבת המועד.
const PERIODS = [
  { key: "past", label: "המועד עבר", test: (d) => d < 0 },
  { key: "week", label: "השבוע הקרוב", test: (d) => d <= 7 },
  { key: "month", label: "החודש הקרוב", test: (d) => d <= 30 },
  { key: "later", label: "בהמשך", test: () => true },
];
// בירור וממתינה לשיבוץ: לפי מנגנון הדחיפות הקיים בלבד.
const URGENCY = [
  { key: "urgent", label: "דחופות", test: isUrgentCard },
  { key: "rest", label: "יתר הפניות", test: () => true },
];
// בדיקת זמינות: לפי משך ההמתנה לתשובות. פנייה בלי בקשות ממתינות (למשל כולם השיבו) מוצגת בקבוצה משלה.
const WAITS = [
  { key: "wait3", label: "ממתינות 3 ימים ומעלה", test: (d) => d != null && d >= 3 },
  { key: "wait1", label: "ממתינות 1–2 ימים", test: (d) => d != null && d >= 1 },
  { key: "wait0", label: "ממתינות מהיום", test: (d) => d != null },
  { key: "none", label: "אין בקשות ממתינות", test: () => true },
];

// הקבוצות של תת־קטגוריה, או null כשהיא מוצגת כרשימה אחת (פנייה חדשה, הרצאות שהתקיימו).
export function sectionsOf(status, items) {
  if (status === "אושרה") return partition(items, PERIODS, (o) => daysUntil(o.date));
  if (status === "ממתין לתשובות") return partition(items, WAITS, maxWaitOf);
  if (status === "פרטים אושרו" || status === "מרצה נבחר") {
    const groups = partition(items, URGENCY, (o) => o);
    // בלי פניות דחופות אין מה להפריד — רשימה אחת, בלי כותרת ״יתר הפניות״ בודדת.
    return groups.some((g) => g.key === "urgent") ? groups : null;
  }
  return null;
}

// ״תאריך ושעה״ — רשימה טבעית בעברית.
const listText = (labels) => (labels.length < 2 ? labels.join("") : `${labels.slice(0, -1).join(", ")} ו${labels[labels.length - 1]}`);
export function missingText(o) {
  const missing = missingOf(formFromView(o), o.confirmedFields, excludedOf(o.intakeRequired));
  return listText(missing.map((f) => f.label));
}
// בכרטיס — שני הפרטים הראשונים ו״עוד N״; הרשימה המלאה בריחוף ובחלון ההשלמה.
export function missingShort(o) {
  const labels = missingOf(formFromView(o), o.confirmedFields, excludedOf(o.intakeRequired)).map((f) => f.label);
  return labels.length > 3 ? `${labels.slice(0, 2).join(", ")} ועוד ${labels.length - 2}` : listText(labels);
}

// חיוויים קומפקטיים באזור ״התאמה ושיבוץ״ — רק מנתוני בקשות הזמינות הקיימים, בלי כללים חדשים.
// alt = הצעת מועד חלופי שממתינה להחלטה · wait = משך ההמתנה לתשובה (ניטרלי — המתנה אינה שגיאה).
export function matchSignals(o) {
  if (o.status !== "ממתין לתשובות" && o.status !== "מרצה נבחר") return [];
  const live = (o.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
  const signals = [];
  const alt = live.filter((r) => responseGroupOf(r) === "alt").length;
  // בקשות עם מועד פתוח — ממתינות לקביעת מועד מול הלקוח.
  const open = live.filter(isOpenDate);
  if (open.length) {
    const interested = open.filter((r) => responseGroupOf(r) === "interested").length;
    signals.push({ key: "open", tone: "open", text: interested ? `מועד פתוח · ${interested} עם עניין` : "מועד פתוח" });
  }
  if (alt) {
    const openAlt = open.some((r) => responseGroupOf(r) === "alt");
    signals.push({ key: "alt", tone: "alt", text: openAlt ? (alt === 1 ? "הוצע מועד" : `${alt} הציעו מועדים`) : alt === 1 ? "הוצע מועד חלופי" : `${alt} הציעו מועד חלופי` });
  }
  if (o.status === "ממתין לתשובות") {
    const times = pendingSentTimes(o);
    if (times.length) {
      signals.push({
        key: "wait",
        tone: "wait",
        text: waitText(times.map(daysSince)),
        title: `ממתינים לתשובה מאז ${fmtDay(Math.min(...times))}`,
      });
    }
  }
  return signals;
}

// אישור זמינות תקף (אותו כלל של nextActionOf) — חיווי ירוק ועדין.
const READY = { text: "ניתן לשבץ", tone: "ready" };
// מרצה זמין אבל עוד אין מחיר — השיבוץ חסום עד שיוזן מחיר (או ״ללא חיוב״).
const NO_PRICE = { text: "מרצה זמין · חסר מחיר כדי לשבץ", tone: "action" };
// כל המרצים השיבו ואף אחד לא זמין — הפנייה תקועה עד שניר בוחר מועמדים נוספים. מוצג באדום, כמו שיבוץ בסיכון.
const NONE_AVAILABLE = { text: "אין מרצים זמינים · לבחור מועמדים נוספים", tone: "risk" };
const noneAvailable = (next) => next.action === "בחירת מועמדים נוספים";

// חיווי תפעולי בתחתית הכרטיס — רק כשהוא מוסיף מידע שלא משתמע מתת־הקטגוריה או מגוף הכרטיס.
// נשען על nextActionOf הקיים; אין כאן כללים חדשים. { text, tone: "risk" | "action" | "wait" | "ready" } או null.
// ״ניתן לשבץ״ רק כשהמועד לא עבר; אחרת — קודם מועד חדש.
const PAST_READY = { text: "המועד עבר · לקבוע מועד חדש", tone: "action" };
const readyOf = (o) => (daysUntil(o.date) < 0 ? PAST_READY : hasPriceDecision(o) ? READY : NO_PRICE);

export function cardAlert(o) {
  if (o.assignmentAtRisk) return { text: "המרצה עדכן שאינו יכול · שיבוץ בסיכון", tone: "risk" };
  const next = nextActionOf(o);
  // פנייה תקועה (אין מרצים זמינים) — לפני מעקב, כדי שהסימון האדום לא ייעלם.
  if (next && noneAvailable(next) && ["ממתין לתשובות", "מרצה נבחר"].includes(o.status)) return NONE_AVAILABLE;
  // מעקב מול הלקוח שהגיע זמנו — לפני שאר החיוויים, כי זו פעולה שניר קבע לעצמו.
  const due = followupDue(o.followupAt);
  if (due) return { text: `${due === "overdue" ? "מעקב באיחור" : "מעקב להיום"}: ${o.followupAction || "לחזור ללקוח"}`, tone: "action" };
  if (!next) return null;
  switch (o.status) {
    case "פרטים אושרו": {
      const approved = o.answers?.approved || 0;
      const who = approved === 1 ? "מרצה אחד אישר זמינות" : `${approved} מרצים אישרו זמינות`;
      // מרצה כבר זמין, אבל הפנייה עוד בבירור: מה נדרש כדי לעבור לממתינה לשיבוץ.
      if (approved) return { text: missingText(o) ? `${who} · להשלים פרטים ולעבור לשיבוץ` : `${who} · לעבור לממתינה לשיבוץ`, tone: "action" };
      return missingText(o) ? null : { text: "הפרטים הושלמו · לשליחת בקשות זמינות", tone: "action" };
    }
    case "ממתין לתשובות":
      if (next.action === "שיבוץ מרצה") return readyOf(o);
      return next.needsNir ? { text: `${next.desc} · ${next.action}`, tone: "action" } : null;
    case "מרצה נבחר":
      if (next.action === "שיבוץ מרצה") return readyOf(o);
      return next.needsNir ? { text: `${next.desc} · ${next.action}`, tone: "action" } : { text: next.desc, tone: "wait" };
    // המועד עבר: הכפתורים ״התקיימה / לא התקיימה״ בכרטיס אומרים את זה בעצמם.
    case "אושרה":
      return o.awaitingReconfirm ? { text: "ממתין לאישור המרצה למועד החדש", tone: "wait" } : null;
    default:
      return null;
  }
}

// סרגל המונים של אזור ״התאמה ושיבוץ״: סירבו · ממתינים, ובשלב ״ממתינה לשיבוץ״ גם אישרו (בשלב התשובות הוא תמיד 0, לכן מוסתר).
// הסכום שלהם הוא כמה נשלחו, ולכן אין מונה ״נשלחו״. מי שהציע מועד חלופי נספר בנפרד, רק כשיש כאלה.
// שלושה מונים בכל שלב, תמיד באותו מקום (28/12): מי שהציע מועד אחר נספר בעמודה משלו בשלב התשובות,
// ובשלב השיבוץ — בתגית קטנה ליד מספר הפנייה (matchTags).
const SENT_COUNTERS = (a, withApproved) => [
  ...(withApproved ? [{ kind: "counter", label: "אישרו", value: String(a.approved || 0), tone: "positive" }] : []),
  { kind: "counter", label: "ממתינים", value: String(a.pending || 0), tone: "waiting" },
  ...(withApproved ? [] : [{ kind: "counter", label: "מועד אחר", value: String(a.alt || 0), tone: "alt" }]),
  { kind: "counter", label: "סירבו", value: String(a.declined || 0), tone: "negative" },
];
// המונים של כרטיס בהתאמה ושיבוץ. בממתינה לתשובות בלי ״אישרו״: אישור ראשון מעביר לממתינה לשיבוץ, ולכן הוא תמיד 0.
export const countersOf = (o) => SENT_COUNTERS(o.answers || {}, o.status === "מרצה נבחר");

// מה שאין לו עמודה קבועה — תגית קטנה: הצעת מועד אחר בשלב השיבוץ, ומי שמעוניין כשהמועד עוד פתוח.
export function matchTags(o) {
  const a = o.answers || {};
  return [
    ...(o.status === "מרצה נבחר" && a.alt ? [{ tone: "alt", label: "מועד אחר", value: a.alt }] : []),
    ...(a.interested ? [{ tone: "interested", label: "מעוניינים", value: a.interested }] : []),
  ];
}

// כותרות העמודות של כל שלב — כתובות פעם אחת, מעל הרשימה.
export const LANE_COLUMNS = {
  "חדשה": { side: ["התקבלה"], end: "מועד ההרצאה" },
  "פרטים אושרו": { side: ["להשלמה"], end: "מועד ההרצאה" },
  "ממתין לתשובות": { side: ["ממתינים", "מועד אחר", "סירבו"], end: "מועד ההרצאה" },
  "מרצה נבחר": { side: ["אישרו", "ממתינים", "סירבו"], end: "מועד ההרצאה" },
  "אושרה": { side: ["מרצה"], end: "מועד ההרצאה" },
  "בוצעה": { side: [], end: "התקיימה" },
};