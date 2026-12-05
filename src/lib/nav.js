import { LayoutDashboard, Users, Inbox, Wallet, User, CalendarDays, Building2, IdCard } from "lucide-react";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard },
  { to: "/accounts", label: "לקוחות", icon: Building2 },
  { to: "/lecturers", label: "מאגר מרצים", icon: Users },
  // מסך עריכת טופס הפנייה מוסתר כרגע — אפשר להחזיר בהוספת השורה: { to: "/contact-form", label: "טופס פנייה", icon: FileText }
];

// אזור המרצה — ארבעה מסכים: פניות, לוח הרצאות, ההרצאות שלי, הפרופיל שלי.
export const lecturerNav = () => [
  { to: "/lecturer/requests", label: "פניות אליי", icon: Inbox },
  { to: "/lecturer/calendar", label: "לוח הרצאות", icon: CalendarDays },
  { to: "/lecturer/lectures", label: "ההרצאות שלי", icon: Wallet },
  { to: "/lecturer/profile", label: "הפרופיל שלי", icon: IdCard },
];