import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import LectureCardCompact from "@/components/lecturer/LectureCardCompact";

// שורת תקציר בעמוד הראשי: שם לקוח ואייקון, מועד ומיקום בלבד; לחיצה עוברת לעמוד הרלוונטי.
export default function OverviewItem({ to, search, item }) {
  return (
    <Link to={to} search={search} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/70">
      <div className="min-w-0 flex-1">
        <LectureCardCompact item={{ ...item, contact: "", contactPhone: "" }} />
      </div>
      <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
    </Link>
  );
}