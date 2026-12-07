// הפעולה הבאה והגורם הממתין לכל פנייה — מקור אחד ללוח, לכרטיסים ולתיק הפנייה.
import { Phone, Send, Clock, UserCheck, Users, CheckCircle2, CalendarClock, Bell } from "lucide-react";
import { overdueInvites } from "@/lib/nudge";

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
  const answered = approved + (a.declined || 0);
  const noneAvailable = approved === 0 && pending === 0 && answered > 0;
  const more = { action: "בחירת מועמדים נוספים", desc: "אף מרצה לא אישר זמינות", waiting: NIR, needsNir: true, icon: Users };
  const waiting = overdueInvites(o);
  const nudge = waiting.length
    ? { action: "נדנוד למרצים", desc: `${waiting.length} לא ענו כבר 24 שעות`, waiting: NIR, needsNir: true, icon: Bell }
    : null;

  switch (o.status) {
    case "חדשה":
      return { action: "חזרה ללקוח", desc: "לברר צורך, מועד ומחיר", waiting: NIR, needsNir: true, icon: Phone };
    case "פרטים אושרו":
      return { action: "שליחת בקשות זמינות", desc: "להשלים פרטים ולבחור מרצים", waiting: NIR, needsNir: true, icon: Send };
    case "ממתין לתשובות":
      if (approved > 0) return { action: "שיבוץ מרצה", desc: `${approved} אישרו זמינות`, waiting: NIR, needsNir: true, icon: UserCheck };
      if (nudge) return nudge;
      if (noneAvailable) return more;
      return { action: "מעקב תשובות", desc: `${answered} השיבו · ${pending} ממתינים`, waiting: "ממתין לתשובות מרצים", needsNir: false, icon: Clock };
    case "מרצה נבחר":
      if (approved > 0) return { action: "שיבוץ מרצה", desc: `${approved} אישרו זמינות`, waiting: NIR, needsNir: true, icon: UserCheck };
      if (nudge) return nudge;
      if (pending > 0) return { action: "מעקב תשובות", desc: `${pending} מרצים טרם השיבו`, waiting: "ממתין לתשובות מרצים", needsNir: false, icon: Clock };
      return more;
    case "אושרה":
      if (daysUntil(o.date) <= 0) return { action: "תיעוד ביצוע", desc: "לאשר שההרצאה התקיימה", waiting: NIR, needsNir: true, icon: CheckCircle2 };
      return { action: "פרטי ההרצאה", desc: "מרצה שובץ, ההרצאה מתוכננת", waiting: "ממתין למועד ההרצאה", needsNir: false, icon: CalendarClock };
    default:
      return null;
  }
}