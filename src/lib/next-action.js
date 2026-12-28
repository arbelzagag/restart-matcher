// הפעולה הבאה והגורם הממתין לכל פנייה — מקור אחד ללוח, לכרטיסים ולתיק הפנייה.
import { Phone, Send, Clock, UserCheck, Users, CheckCircle2, CalendarClock } from "lucide-react";

export function daysUntil(dateStr) {
  if (!dateStr) return Infinity;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
}

const NIR = "ממתין לך";

// { action, desc, waiting, needsNir, icon } או null לפנייה שהסתיימה.
export function nextActionOf(o) {
  const a = o.answers || {};
  const approved = a.approved || 0;
  const pending = a.pending || 0;
  // ״מעוניין/ת״ במועד פתוח — יש עניין, אבל עוד אין מועד לשבץ אליו.
  const interested = a.interested || 0;
  // הצעת מועד חלופי: מרצה שלא יכול במועד המקורי אבל הציע אחר — ניר מחליט.
  const alt = a.alt || 0;
  const answered = approved + interested + alt + (a.declined || 0);
  const noneAvailable = approved === 0 && interested === 0 && alt === 0 && pending === 0 && answered > 0;
  const more = { action: "בחירת מועמדים נוספים", desc: "אף מרצה לא אישר זמינות", waiting: NIR, needsNir: true, icon: Users };

  switch (o.status) {
    case "חדשה":
      return { action: "חזרה ללקוח", desc: "לברר צורך, מועד ומחיר", waiting: NIR, needsNir: true, icon: Phone };
    case "פרטים אושרו":
      return { action: "שליחת בקשות זמינות", desc: "להשלים פרטים ולבחור מרצים", waiting: NIR, needsNir: true, icon: Send };
    case "ממתין לתשובות":
      if (approved > 0) return { action: "שיבוץ מרצה", desc: `${approved === 1 ? "מרצה אחד אישר" : `${approved} מרצים אישרו`} זמינות`, waiting: NIR, needsNir: true, icon: UserCheck };
      if (interested > 0) return { action: "קביעת מועד", desc: `${interested} מעוניינים במועד פתוח`, waiting: NIR, needsNir: true, icon: CalendarClock };
      if (alt > 0) return { action: "החלטה על מועד חלופי", desc: alt === 1 ? "יש הצעה למועד אחר" : `${alt} הציעו מועד אחר`, waiting: NIR, needsNir: true, icon: CalendarClock };
      if (noneAvailable) return more;
      // נשלחו בקשות ונסגרו (למשל השיבוץ בוטל) — אין למי לחכות. הניסוח בלבד: סימון ״דורשת טיפול״ בלוח לא משתנה כאן.
      if (pending === 0) return { action: "בחירת מרצים", desc: "אין בקשות פתוחות. יש לבחור מרצים ולשלוח בקשה", waiting: "אין בקשות פתוחות", needsNir: false, icon: Send };
      return { action: "מעקב תשובות", desc: `${answered ? `${answered} השיבו · ` : ""}${pending === 1 ? "ממתינים לתשובה אחת" : `ממתינים ל־${pending} תשובות`}`, waiting: "ממתין לתשובות מרצים", needsNir: false, icon: Clock };
    case "מרצה נבחר":
      if (approved > 0) return { action: "שיבוץ מרצה", desc: `${approved === 1 ? "מרצה אחד אישר" : `${approved} מרצים אישרו`} זמינות`, waiting: NIR, needsNir: true, icon: UserCheck };
      if (alt > 0) return { action: "החלטה על מועד חלופי", desc: alt === 1 ? "יש הצעה למועד אחר" : `${alt} הציעו מועד אחר`, waiting: NIR, needsNir: true, icon: CalendarClock };
      if (pending > 0) return { action: "מעקב תשובות", desc: `${pending} מרצים טרם השיבו`, waiting: "ממתין לתשובות מרצים", needsNir: false, icon: Clock };
      return more;
    case "אושרה":
      if (daysUntil(o.date) <= 0) return { action: "תיעוד ביצוע", desc: "לאשר שההרצאה התקיימה", waiting: NIR, needsNir: true, icon: CheckCircle2 };
      return { action: "פרטי ההרצאה", desc: "מרצה שובץ, ההרצאה מתוכננת", waiting: "ממתין למועד ההרצאה", needsNir: false, icon: CalendarClock };
    default:
      return null;
  }
}