// שלוש קבוצות הלוח הראשי, שני שלבים בכל אחת. תצוגה בלבד — הסטטוסים עצמם לא משתנים.
import { Handshake, CalendarSearch, CircleCheck } from "lucide-react";

export const BOARD_GROUPS = [
  {
    key: "sales",
    title: "מכירה ובירור",
    subtitle: "קבלת פניות, איסוף פרטים ובירור צרכים",
    icon: Handshake,
    tone: {
      head: "bg-board-sales-soft",
      grad: "from-board-sales-soft",
      lane: "bg-board-sales-lane",
      name: "text-board-sales",
      rule: "border-board-sales",
      bar: "bg-board-sales",
      chip: "bg-board-sales/10 text-board-sales",
    },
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
    tone: {
      head: "bg-board-match-soft",
      grad: "from-board-match-soft",
      lane: "bg-board-match-lane",
      name: "text-board-match",
      rule: "border-board-match",
      bar: "bg-board-match",
      chip: "bg-board-match/10 text-board-match",
    },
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
    tone: {
      head: "bg-board-ops-soft",
      grad: "from-board-ops-soft",
      lane: "bg-board-ops-lane",
      name: "text-board-ops",
      rule: "border-board-ops",
      bar: "bg-board-ops",
      chip: "bg-board-ops/10 text-board-ops",
    },
    lanes: [
      { status: "אושרה", label: "מתוכננת" },
      { status: "בוצעה", label: "התקיימו לאחרונה", history: true },
    ],
  },
];