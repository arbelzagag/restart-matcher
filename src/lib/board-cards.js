// תצוגת הלוח הראשי: מיון לכל תת־קטגוריה ושורות המידע בכרטיס. תצוגה בלבד — אין כאן לוגיקה עסקית.
import { nextActionOf } from "@/lib/next-action";
import { formFromView, missingOf, excludedOf } from "@/lib/inquiry";

export const RECENT_DAYS = 30;
export const RECENT_MAX = 5;
const NONE = "טרם נקבע";

const fmtDate = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const when = (o) => (o.date ? `${fmtDate(o.date)}${o.time ? ` · ${o.time}` : ""}` : NONE);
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

// התקיימו לאחרונה: 30 הימים האחרונים, מהחדשה לישנה.
export function recentDone(items) {
  const since = new Date(Date.now() - RECENT_DAYS * 864e5).toISOString().slice(0, 10);
  return items.filter((o) => (o.date || o.executionDate || "") >= since).sort((a, b) => byDate(b, a));
}

function missingText(o) {
  const missing = missingOf(formFromView(o), o.confirmedFields, excludedOf(o.intakeRequired));
  return missing.length ? missing.map((f) => f.label).join(", ") : "הכול אושר";
}

// שורות המידע בכרטיס לפי השלב.
export function cardLines(o, nameOf) {
  const a = o.answers || {};
  switch (o.status) {
    case "חדשה":
      return [["נושא", o.topic || NONE], ["התקבלה", fmtDate(o.createdDate) || NONE], ["מועד מבוקש", when(o)]];
    case "פרטים אושרו":
      return [["נושא", o.topic || NONE], ["מועד מבוקש", when(o)], ["חסר", missingText(o)]];
    case "ממתין לתשובות":
      return [["מועד", when(o)], ["נשלחו", `${(a.approved || 0) + (a.declined || 0) + (a.pending || 0)} · אישרו ${a.approved || 0} · סירבו ${a.declined || 0} · ממתינות ${a.pending || 0}`]];
    case "מרצה נבחר":
      return [["מועד", when(o)], ["אישרו זמינות", String(a.approved || 0)], ["מרצה מועדף", o.preferred?.length ? o.preferred.map(nameOf).join(", ") : "אין"]];
    case "אושרה":
      return [["מרצה", nameOf(o.lecturer) || NONE], ["מועד", when(o)], ["מיקום", o.location || NONE]];
    case "בוצעה":
      return [["מרצה", nameOf(o.lecturer) || NONE], ["מועד", fmtDate(o.date) || NONE], ["סטטוס", "התקיימה"]];
    default:
      return [];
  }
}