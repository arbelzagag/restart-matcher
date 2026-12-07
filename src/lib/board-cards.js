// תצוגת הלוח הראשי: מיון לכל תת־קטגוריה ושורות המידע בכרטיס. תצוגה בלבד — אין כאן לוגיקה עסקית.
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { formFromView, missingOf, excludedOf } from "@/lib/inquiry";

export const RECENT_DAYS = 30;
export const RECENT_MAX = 5;
const NONE = "טרם נקבע";

// אותה הגדרת דחיפות שמשמשת את סרגל הסינון — מוצגת גם כחיווי קטן בכרטיס.
export const URGENT_DAYS = 14;
export const isUrgentCard = (o) => o.boardState === "open" && daysUntil(o.date) <= URGENT_DAYS;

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

function missingText(o) {
  const missing = missingOf(formFromView(o), o.confirmedFields, excludedOf(o.intakeRequired));
  return missing.map((f) => f.label).join(", ");
}

// חיווי תפעולי בתחתית הכרטיס — רק כשהוא מוסיף מידע שלא משתמע מתת־הקטגוריה או מגוף הכרטיס.
// נשען על nextActionOf הקיים; אין כאן כללים חדשים. { text, tone: "risk" | "action" | "wait" } או null.
export function cardAlert(o) {
  if (o.assignmentAtRisk) return { text: "המרצה עדכן שאינו יכול · שיבוץ בסיכון", tone: "risk" };
  const next = nextActionOf(o);
  if (!next) return null;
  switch (o.status) {
    case "פרטים אושרו":
      return missingText(o) ? null : { text: "הפרטים הושלמו · לשליחת בקשות זמינות", tone: "action" };
    case "ממתין לתשובות":
      return next.needsNir ? { text: next.action === "שיבוץ מרצה" ? "ניתן לשבץ מרצה" : `${next.desc} · ${next.action}`, tone: "action" } : null;
    case "מרצה נבחר":
      if (next.action === "שיבוץ מרצה") return null;
      return next.needsNir ? { text: `${next.desc} · ${next.action}`, tone: "action" } : { text: next.desc, tone: "wait" };
    case "אושרה":
      return next.needsNir ? { text: "מועד ההרצאה עבר · לתיעוד ביצוע", tone: "action" } : null;
    default:
      return null;
  }
}

// שורות המידע בכרטיס לפי השלב.
export function cardLines(o, nameOf) {
  const a = o.answers || {};
  switch (o.status) {
    case "חדשה":
      return [["נושא", o.topic || NONE], ["התקבלה", fmtDate(o.createdDate) || NONE], ["מועד מבוקש", requestedWhen(o)]];
    case "פרטים אושרו": {
      const missing = missingText(o);
      return [["נושא", o.topic || NONE], ["מועד מבוקש", requestedWhen(o)], ...(missing ? [["חסר", missing]] : [])];
    }
    case "ממתין לתשובות":
      return [["מועד", when(o)], ["נשלחו", String((a.approved || 0) + (a.declined || 0) + (a.pending || 0))], ["אישרו", String(a.approved || 0)], ["סירבו", String(a.declined || 0)], ["ממתינות", String(a.pending || 0)]];
    case "מרצה נבחר": {
      const preferred = (o.preferred || []).map(nameOf).filter(Boolean);
      return [["מועד", when(o)], ["אישרו זמינות", String(a.approved || 0)], ...(preferred.length ? [["מרצה מועדף", preferred.join(", ")]] : [])];
    }
    case "אושרה":
      return [["מרצה", nameOf(o.lecturer) || NONE], ["מועד", when(o)], ["מיקום", o.location || NONE]];
    case "בוצעה":
      return [["מרצה", nameOf(o.lecturer) || NONE], ["מועד", fmtDate(o.date) || NONE]];
    default:
      return [];
  }
}