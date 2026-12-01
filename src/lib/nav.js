import { LayoutDashboard, BarChart3, Users, Inbox, Wallet, User, CalendarDays, Building2 } from "lucide-react";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard },
  { to: "/overview", label: "מבט על", icon: BarChart3 },
  { to: "/accounts", label: "לקוחות", icon: Building2 },
  { to: "/lecturers", label: "מאגר מרצים", icon: Users },
];

// אזור המרצה — שלושה מסכים נפרדים: פניות, הרצאות ושכר, פרופיל.
export const lecturerNav = () => [
  { to: "/lecturer/requests", label: "פניות אליי", icon: Inbox },
  { to: "/lecturer/calendar", label: "לוח הרצאות", icon: CalendarDays },
  { to: "/lecturer/lectures", label: "ההרצאות שלי", icon: Wallet },
];