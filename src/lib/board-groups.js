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
      halo: "bg-[radial-gradient(ellipse_at_78%_50%,hsl(var(--board-sales)/0.07),hsl(var(--board-sales)/0.025)_45%,transparent_78%)]",
      laneSoft: "bg-board-sales-lane/85",
    },
    lanes: [
      { status: "חדשה", label: "ממתינה לשיחה" },
      { status: "פרטים אושרו", label: "בירור וסגירת פרטים" },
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
      halo: "bg-[radial-gradient(ellipse_at_78%_50%,hsl(var(--board-match)/0.07),hsl(var(--board-match)/0.025)_45%,transparent_78%)]",
      laneSoft: "bg-board-match-lane/85",
    },
    lanes: [
      { status: "ממתין לתשובות", label: "ממתינה לתשובות מרצים" },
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
      halo: "bg-[radial-gradient(ellipse_at_78%_50%,hsl(var(--board-ops)/0.07),hsl(var(--board-ops)/0.025)_45%,transparent_78%)]",
      laneSoft: "bg-board-ops-lane/85",
    },
    lanes: [
      // מתוכננת: חלוקה פנימית לפי קרבת המועד (sectionsOf).
      { status: "אושרה", label: "מתוכננת" },
      { status: "בוצעה", label: "הרצאות שהתקיימו", history: true },
    ],
  },
];