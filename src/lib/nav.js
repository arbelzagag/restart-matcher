import { LayoutDashboard, Users, Inbox, Wallet, User, CalendarDays, Building2, FileText } from "lucide-react";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard },
  { to: "/accounts", label: "לקוחות", icon: Building2 },
  { to: "/lecturers", label: "מאגר מרצים", icon: Users },
  { to: "/contact-form", label: "טופס פנייה", icon: FileText },
];

// אזור המרצה — שלושה מסכים נפרדים: פניות, הרצאות ושכר, פרופיל.
export const lecturerNav = () => [
  { to: "/lecturer/requests", label: "פניות אליי", icon: Inbox },
  { to: "/lecturer/calendar", label: "לוח הרצאות", icon: CalendarDays },
  { to: "/lecturer/lectures", label: "ההרצאות שלי", icon: Wallet },
];