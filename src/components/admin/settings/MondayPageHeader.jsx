import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// הכותרת והלשוניות של "סנכרון עם Monday": מצב ובעיות (כולל השבתה ופריטים חדשים), ועמודות לעריכה.
const TABS = [
  { to: "/settings/monday", key: "status", label: "מצב ובעיות" },
  { to: "/settings/monday/columns", key: "columns", label: "עמודות לעריכה" },
];

export default function MondayPageHeader({ active, children }) {
  return (
    <div>
      <Link to="/monday-shadow" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
        <ChevronRight className="size-4" aria-hidden />
        עמוד Monday
      </Link>
      <h1 className="mt-2 text-[28px] font-bold text-foreground">סנכרון עם Monday</h1>
      <nav aria-label="סנכרון עם Monday" className="mt-3 flex gap-5 border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.key}
            to={t.to}
            aria-current={t.key === active ? "page" : undefined}
            className={cn("-mb-px border-b-2 px-1 pb-2 text-[15px] font-semibold transition-colors", t.key === active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children && <p className="mt-4 text-[15px] text-muted-foreground">{children}</p>}
    </div>
  );
}
