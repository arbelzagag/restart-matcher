import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import LectureCardCompact from "@/components/lecturer/LectureCardCompact";

// שורת תקציר אחת בתבנית הכרטיס הקומפקטית; לחיצה עוברת לעמוד הרלוונטי.
export default function OverviewItem({ to, search, item, status, tag }) {
  return (
    <Link to={to} search={search} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/70">
      <div className="min-w-0 flex-1">
        <LectureCardCompact
          item={item}
          status={status}
          aside={tag && <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">{tag}</span>}
        />
      </div>
      <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
    </Link>
  );
}