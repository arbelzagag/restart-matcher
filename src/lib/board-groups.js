// שלוש קבוצות הלוח הראשי, שני שלבים בכל אחת. תצוגה בלבד — הסטטוסים עצמם לא משתנים.
import { Phone, UserRoundCheck, CircleCheck } from "lucide-react";

export const BOARD_GROUPS = [
  {
    key: "sales",
    title: "מכירה ובירור",
    subtitle: "קבלת פניות, איסוף פרטים ובירור צרכים",
    icon: Phone,
    tone: {
      head: "bg-board-sales-soft",
      name: "text-board-sales",
      bar: "bg-board-sales",
      top: "border-t-board-sales",
      // אייקון הקטגוריה ומספרי השלבים.
      fill: "bg-board-sales text-white",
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
    icon: UserRoundCheck,
    tone: {
      head: "bg-board-match-soft",
      name: "text-board-match",
      bar: "bg-board-match",
      top: "border-t-board-match-fill",
      // אייקון הקטגוריה ומספרי השלבים.
      fill: "bg-board-match-fill text-[#3d2a10]",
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
      name: "text-board-ops",
      bar: "bg-board-ops",
      top: "border-t-board-ops",
      // אייקון הקטגוריה ומספרי השלבים.
      fill: "bg-board-ops text-white",
    },
    lanes: [
      // מתוכננת: חלוקה פנימית לפי קרבת המועד (sectionsOf).
      { status: "אושרה", label: "מתוכננת" },
      { status: "בוצעה", label: "הרצאות שהתקיימו", history: true },
    ],
  },
];