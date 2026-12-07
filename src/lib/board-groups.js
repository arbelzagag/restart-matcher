// שלוש קבוצות הלוח הראשי, שני שלבים בכל אחת. תצוגה בלבד — הסטטוסים עצמם לא משתנים.
import { Handshake, CalendarSearch, CircleCheck } from "lucide-react";

export const BOARD_GROUPS = [
  {
    key: "sales",
    title: "מכירה ובירור",
    subtitle: "קבלת פניות, איסוף פרטים ובירור צרכים",
    icon: Handshake,
    head: "bg-sky-50 border-sky-100",
    iconTone: "text-sky-700 bg-white",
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
    head: "bg-amber-50 border-amber-100",
    iconTone: "text-amber-700 bg-white",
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
    head: "bg-emerald-50 border-emerald-100",
    iconTone: "text-emerald-700 bg-white",
    lanes: [
      { status: "אושרה", label: "מתוכננת" },
      { status: "בוצעה", label: "התקיימו לאחרונה", hint: "30 הימים האחרונים", history: true },
    ],
  },
];