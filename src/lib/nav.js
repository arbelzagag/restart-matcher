import { LayoutDashboard, BarChart3, Users, Inbox, Wallet, User, CalendarDays, History } from "lucide-react";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard },
  { to: "/overview", label: "מבט על", icon: BarChart3 },
  { to: "/lecturers", label: "מאגר מרצים", icon: Users },
];

// אזור המרצה — שלושה מסכים נפרדים: פניות, הרצאות ושכר, פרופיל.
export const lecturerNav = () => [
  { to: "/lecturer/requests", label: "פניות אליי", icon: Inbox },
  { to: "/lecturer/calendar", label: "לוח הרצאות", icon: CalendarDays },
  { to: "/lecturer/lectures", label: "הרצאות ושכר", icon: Wallet },
  { to: "/lecturer/history", label: "היסטוריית הרצאות", icon: History },
];