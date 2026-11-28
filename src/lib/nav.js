import { LayoutDashboard, BarChart3, Users, Inbox, Wallet } from "lucide-react";
import { openOpportunities, myAvailabilityRequests } from "@/lib/sample-data";

export const adminNav = () => [
  { to: "/dashboard", label: "לוח ראשי", icon: LayoutDashboard, badge: openOpportunities.length },
  { to: "/overview", label: "מבט על", icon: BarChart3 },
  { to: "/lecturers", label: "מאגר מרצים", icon: Users },
];

export const lecturerNav = () => [
  { to: "/my-home", label: "הפניות שלי", icon: Inbox, badge: myAvailabilityRequests.length },
  { to: "/my-lectures", label: "לוח בקרה", icon: Wallet },
];