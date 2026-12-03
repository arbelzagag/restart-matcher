import { Link } from "@tanstack/react-router";
import { CalendarDays, List } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/lecturer/calendar", label: "לוח שנה", icon: CalendarDays },
  { to: "/lecturer/calendar/list", label: "רשימת הרצאות קרובות", icon: List },
];

// לשוניות התצוגה במסך לוח ההרצאות.
export default function CalendarViewTabs({ active }) {
  return (
    <nav role="tablist" className="mb-5 inline-flex rounded-xl border border-[#d5e2e4] bg-white p-1">
      {TABS.map(({ to, label, icon: Icon }) => {
        const on = active === to;
        return (
          <Link
            key={to}
            to={to}
            role="tab"
            aria-selected={on}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 text-[15px] font-semibold transition-colors duration-200",
              on ? "bg-[#00707a] text-white" : "text-[#5d7378] hover:bg-[#e3f1f2] hover:text-[#00707a]"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}