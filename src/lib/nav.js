import { LayoutDashboard, Users, Inbox, Presentation, User, CalendarDays, CalendarRange, Building2, IdCard, ClipboardList, History, Settings, BarChart3, Undo2 } from "lucide-react";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard },
  // יומן חודשי, הרצאות שהתקיימו וכל מה שלא יצא לפועל. הלוח הראשי נשאר לפניות שבטיפול.
  { to: "/lectures", label: "הרצאות", icon: CalendarRange },
  { to: "/come-back", label: "מעקב לקוחות", icon: Undo2 },
  { to: "/accounts", label: "לקוחות", icon: Building2 },
  // badgeKey: מונה מרצים שעדכנו פרטים בפרופיל ועוד לא נצפו (AppLayout ממלא אותו; אין שינויים — אין מונה).
  { to: "/lecturers", label: "מאגר מרצים", icon: Users, badgeKey: "lecturerChanges" },
  { to: "/reports", label: "דוחות", icon: BarChart3 },
  { to: "/activity", label: "יומן פעילות", icon: History },
  { to: "/settings", label: "הגדרות", icon: Settings },
  // כפתור בולט בתחתית התפריט — פותח את הטופס הציבורי בלשונית חדשה.
  { to: "/form", label: "טופס הזמנה", icon: ClipboardList, cta: true },
  // מסך עריכת טופס הפנייה מוסתר כרגע — אפשר להחזיר בהוספת השורה: { to: "/contact-form", label: "טופס פנייה", icon: FileText }
];

// אזור המרצה — ארבעה מסכים: פניות, לוח הרצאות, ההרצאות שלי, הפרופיל שלי.
export const lecturerNav = () => [
  { to: "/lecturer", label: "ראשי", icon: LayoutDashboard, exact: true },
  { to: "/lecturer/requests", label: "פניות אליי", icon: Inbox },
  { to: "/lecturer/calendar", label: "לוח הרצאות", icon: CalendarDays },
  { to: "/lecturer/lectures", label: "ההרצאות שלי", icon: Presentation },
  { to: "/lecturer/profile", label: "הפרופיל שלי", icon: IdCard },
];