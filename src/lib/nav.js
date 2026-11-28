import { LayoutDashboard, BarChart3, Users, Inbox, Wallet, User, Plug } from "lucide-react";
import { openOpportunities, myAvailabilityRequests } from "@/lib/sample-data";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard, badge: openOpportunities.length },
  { to: "/overview", label: "מבט על", icon: BarChart3 },
  { to: "/lecturers", label: "מאגר מרצים", icon: Users },
  { to: "/monday", label: "חיבור ל־Monday", icon: Plug },
];

// אזור המרצה — שלושה מסכים נפרדים: פניות, הרצאות ושכר, פרופיל.
export const lecturerNav = () => [
  { to: "/lecturer/requests", label: "פניות אליי", icon: Inbox, badge: myAvailabilityRequests.length },
  { to: "/lecturer/lectures", label: "הרצאות ושכר", icon: Wallet },
  { to: "/lecturer/profile", label: "הפרופיל שלי", icon: User },
];