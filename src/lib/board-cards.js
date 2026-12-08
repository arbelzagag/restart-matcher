// תצוגת הלוח הראשי: מיון לכל תת־קטגוריה ושורות המידע בכרטיס. תצוגה בלבד — אין כאן לוגיקה עסקית.
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { formFromView, missingOf, excludedOf } from "@/lib/inquiry";
import { responseGroupOf } from "@/lib/response-groups";

export const RECENT_DAYS = 30;
export const RECENT_MAX = 5;
const NONE = "טרם נקבע";

// אותה הגדרת דחיפות שמשמשת את סרגל הסינון — מוצגת גם כחיווי קטן בכרטיס.
export const URGENT_DAYS = 14;
// הרצאה מתוכננת כבר שובצה — אינה מסומנת כדחופה.
export const isUrgentCard = (o) => o.boardState === "open" && o.status !== "אושרה" && daysUntil(o.date) <= URGENT_DAYS;
// הסיבה לדחיפות, בקצרה — מתוך אותו נתון (מועד ההרצאה).
export function urgencyText(o) {
  const d = daysUntil(o.date);
  return d < 0 ? "המועד עבר" : d === 0 ? "ההרצאה היום" : d === 1 ? "ההרצאה מחר" : `בעוד ${d} ימים`;
}

const fmtDate = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const when = (o) => (o.date ? `${fmtDate(o.date)}${o.time ? ` · ${o.time}` : ""}` : NONE);
// המועד המבוקש מוצג בתאריך בלבד.
const requestedWhen = (o) => (o.date ? fmtDate(o.date) : NONE);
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

// התקיימו לאחרונה: טווח הימים הנבחר (ברירת מחדל 30), מהחדשה לישנה.
export function recentDone(items, days = RECENT_DAYS) {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  return items.filter((o) => (o.date || o.executionDate || "") >= since).sort((a, b) => byDate(b, a));
}

// מתוכננת: חלוקה לפי קרבת המועד. הרשימה כבר ממוינת לפי מועד, כך שהסדר נשמר בתוך כל תקופה.
const PERIODS = [
  { key: "past", label: "המועד עבר", test: (d) => d < 0 },
  { key: "week", label: "השבוע הקרוב", test: (d) => d <= 7 },
  { key: "month", label: "החודש הקרוב", test: (d) => d <= 30 },
  { key: "later", label: "בהמשך", test: () => true },
];

export function byPeriod(items) {
  const groups = PERIODS.map((p) => ({ key: p.key, label: p.label, items: [] }));
  items.forEach((o) => {
    const d = daysUntil(o.date);
    groups[PERIODS.findIndex((p) => p.test(d))].items.push(o);
  });
  return groups.filter((g) => g.items.length);
}

function missingText(o) {
  const missing = missingOf(formFromView(o), o.confirmedFields, excludedOf(o.intakeRequired));
  return missing.map((f) => f.label).join(", ");
}

// מועד בלי אזור זמן נשמר כ-UTC.
const toTime = (s) => Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);
const fmtDay = (t) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).format(t);

// חיוויים קומפקטיים באזור ״התאמה ושיבוץ״ — רק מנתוני בקשות הזמינות הקיימים, בלי כללים חדשים.
// alt = הצעת מועד חלופי שממתינה להחלטה · wait = הבקשה הוותיקה שעדיין ממתינה לתשובה (לפי מועד השליחה בלבד).
export function matchSignals(o) {
  if (o.status !== "ממתין לתשובות" && o.status !== "מרצה נבחר") return [];
  const live = (o.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
  const signals = [];
  const alt = live.filter((r) => responseGroupOf(r) === "alt").length;
  if (alt) signals.push({ key: "alt", tone: "alt", text: alt === 1 ? "הוצע מועד חלופי" : `${alt} הציעו מועד חלופי` });
  if (o.status === "ממתין לתשובות") {
    const sent = live.filter((r) => r.status === "pending" && r.sentAt).map((r) => toTime(r.sentAt)).filter(Number.isFinite);
    if (sent.length) {
      const oldest = Math.min(...sent);
      const days = Math.floor((Date.now() - oldest) / 864e5);
      signals.push({
        key: "wait",
        tone: "wait",
        text: days <= 0 ? "הבקשה הוותיקה נשלחה היום" : days === 1 ? "הבקשה הוותיקה ממתינה יום אחד" : `הבקשה הוותיקה ממתינה ${days} ימים`,
        title: `הבקשה הוותיקה שעדיין ממתינה לתשובה נשלחה ב־${fmtDay(oldest)}`,
      });
    }
  }
  return signals;
}

// אישור זמינות תקף (אותו כלל של nextActionOf) — חיווי ירוק ועדין.
const READY = { text: "ניתן לשבץ", tone: "ready" };

// חיווי תפעולי בתחתית הכרטיס — רק כשהוא מוסיף מידע שלא משתמע מתת־הקטגוריה או מגוף הכרטיס.
// נשען על nextActionOf הקיים; אין כאן כללים חדשים. { text, tone: "risk" | "action" | "wait" | "ready" } או null.
export function cardAlert(o) {
  if (o.assignmentAtRisk) return { text: "המרצה עדכן שאינו יכול · שיבוץ בסיכון", tone: "risk" };
  const next = nextActionOf(o);
  if (!next) return null;
  switch (o.status) {
    case "פרטים אושרו":
      return missingText(o) ? null : { text: "הפרטים הושלמו · לשליחת בקשות זמינות", tone: "action" };
    case "ממתין לתשובות":
      if (next.action === "שיבוץ מרצה") return READY;
      return next.needsNir ? { text: `${next.desc} · ${next.action}`, tone: "action" } : null;
    case "מרצה נבחר":
      if (next.action === "שיבוץ מרצה") return READY;
      return next.needsNir ? { text: `${next.desc} · ${next.action}`, tone: "action" } : { text: next.desc, tone: "wait" };
    case "אושרה":
      return next.needsNir ? { text: "מועד ההרצאה עבר · לתיעוד ביצוע", tone: "action" } : null;
    default:
      return null;
  }
}

// שורות המידע בכרטיס לפי השלב. kind קובע את מקומה של השורה בכרטיס ואת משקלה הוויזואלי.
// received = תאריך קבלה (ראש הכרטיס) · topic = נושא · date = מועד ההרצאה · counter = מוני זמינות · meta = מידע משני · missing = חסר.
export function cardLines(o, nameOf) {
  const a = o.answers || {};
  switch (o.status) {
    case "חדשה":
      return [
        { kind: "received", label: "התקבלה", value: fmtDate(o.createdDate) || NONE },
        // נושא הבקשה בלבד — בלי תגיות הערכים.
        { kind: "topic", label: "נושא", value: o.requestedTopic || NONE },
        { kind: "date", label: "מועד מבוקש", value: requestedWhen(o) },
      ];
    case "פרטים אושרו": {
      const missing = missingText(o);
      return [
        { kind: "topic", label: "נושא", value: o.requestedTopic || NONE },
        { kind: "date", label: "מועד מבוקש", value: requestedWhen(o) },
        ...(missing ? [{ kind: "missing", label: "נדרש להשלמה", value: missing }] : []),
      ];
    }
    case "ממתין לתשובות":
      return [
        { kind: "date", label: "מועד", value: when(o) },
        { kind: "counter", label: "נשלחו", value: String((a.approved || 0) + (a.declined || 0) + (a.pending || 0)) },
        { kind: "counter", label: "אישרו", value: String(a.approved || 0), tone: "positive" },
        { kind: "counter", label: "סירבו", value: String(a.declined || 0), tone: "negative" },
        { kind: "counter", label: "ממתינים", value: String(a.pending || 0), tone: "waiting" },
      ];
    case "מרצה נבחר": {
      const preferred = (o.preferred || []).map(nameOf).filter(Boolean);
      return [
        { kind: "date", label: "מועד", value: when(o) },
        { kind: "meta", label: "אישרו זמינות", value: String(a.approved || 0), tone: "positive" },
        ...(preferred.length ? [{ kind: "meta", label: "מרצה מועדף", value: preferred.join(", ") }] : []),
      ];
    }
    case "אושרה":
      return [
        { kind: "date", label: "מועד", value: when(o) },
        { kind: "meta", label: "מרצה", value: nameOf(o.lecturer) || NONE },
        { kind: "meta", label: "מיקום", value: o.location || NONE },
      ];
    case "בוצעה":
      return [
        { kind: "date", label: "מועד", value: fmtDate(o.date) || NONE },
        { kind: "meta", label: "מרצה", value: nameOf(o.lecturer) || NONE },
      ];
    default:
      return [];
  }
}