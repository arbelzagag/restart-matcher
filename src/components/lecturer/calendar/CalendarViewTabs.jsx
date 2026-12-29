import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/lecturer/calendar", label: "לוח שנה" },
  { to: "/lecturer/calendar/list", label: "הרצאות קרובות" },
];

// לשוניות התצוגה — קו תחתון עדין ללשונית הפעילה.
export default function CalendarViewTabs() {
  // הלשונית הפעילה נגזרת מהכתובת עצמה — כך רענון או קישור ישיר תמיד מסונכרנים.
  const active = useRouterState({ select: (s) => s.location.pathname.replace(/\/+$/, "") });
  return (
    <nav role="tablist" className="mb-6 flex gap-7 border-b border-[#dbe6e8]">
      {TABS.map(({ to, label }) => {
        const on = active === to;
        return (
          <Link
            key={to}
            to={to}
            role="tab"
            aria-selected={on}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-[14.5px] transition-colors duration-200",
              on ? "border-primary font-bold text-foreground" : "border-transparent font-medium text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}