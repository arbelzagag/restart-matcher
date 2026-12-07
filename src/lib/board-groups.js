// שלוש קבוצות הלוח הראשי, שני שלבים בכל אחת. תצוגה בלבד — הסטטוסים עצמם לא משתנים.
import { Handshake, CalendarSearch, CircleCheck } from "lucide-react";

export const BOARD_GROUPS = [
  {
    key: "sales",
    title: "מכירה ובירור",
    subtitle: "קבלת פניות, איסוף פרטים ובירור צרכים",
    icon: Handshake,
    tone: { border: "border-sky-100", head: "bg-sky-50/80 border-sky-100", body: "bg-sky-50/30", lane: "bg-sky-100/60 text-sky-900", name: "text-sky-800" },
    lanes: [
      { status: "חדשה", label: "פנייה חדשה" },
      { status: "פרטים אושרו", label: "בירור" },
    ],
  },
  {
    key: "match",
    title: "התאמה ושיבוץ",
    subtitle: "בדיקת זמינות ושיבוץ המרצה המתאים",
    icon: CalendarSearch,
    tone: { border: "border-amber-100", head: "bg-amber-50/80 border-amber-100", body: "bg-amber-50/30", lane: "bg-amber-100/60 text-amber-900", name: "text-amber-800" },
    lanes: [
      { status: "ממתין לתשובות", label: "בדיקת זמינות" },
      { status: "מרצה נבחר", label: "ממתינה לשיבוץ" },
    ],
  },
  {
    key: "ops",
    title: "תפעול וביצוע",
    subtitle: "הרצאות מתוכננות ותיעוד ביצוע",
    icon: CircleCheck,
    tone: { border: "border-emerald-100", head: "bg-emerald-50/80 border-emerald-100", body: "bg-emerald-50/30", lane: "bg-emerald-100/60 text-emerald-900", name: "text-emerald-800" },
    lanes: [
      { status: "אושרה", label: "מתוכננת" },
      { status: "בוצעה", label: "התקיימו לאחרונה", hint: "30 הימים האחרונים", history: true },
    ],
  },
];