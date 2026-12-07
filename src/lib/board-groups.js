// שלוש קבוצות הלוח הראשי, שני שלבים בכל אחת. תצוגה בלבד — הסטטוסים עצמם לא משתנים.
import { Handshake, CalendarSearch, CircleCheck } from "lucide-react";

export const BOARD_GROUPS = [
  {
    key: "sales",
    title: "מכירה ובירור",
    subtitle: "קבלת פניות, איסוף פרטים ובירור צרכים",
    icon: Handshake,
    tone: { head: "bg-board-sales-soft", name: "text-board-sales", rule: "border-board-sales" },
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
    tone: { head: "bg-board-match-soft", name: "text-board-match", rule: "border-board-match" },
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
    tone: { head: "bg-board-ops-soft", name: "text-board-ops", rule: "border-board-ops" },
    lanes: [
      { status: "אושרה", label: "מתוכננת" },
      { status: "בוצעה", label: "התקיימו לאחרונה", hint: "30 הימים האחרונים", history: true },
    ],
  },
];