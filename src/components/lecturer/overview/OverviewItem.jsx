import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import LectureCardCompact from "@/components/lecturer/LectureCardCompact";
import { cn } from "@/lib/utils";

// שורת תקציר בעמוד הראשי: שם לקוח ואייקון, מועד ומיקום בלבד; לחיצה עוברת לעמוד הרלוונטי.
// past — הרצאה שעדיין משובצת אבל מועדה עבר (לא סומנה ״התקיימה״ / ״לא התקיימה״): באפור, כמו ״הרצאה שעברה״ בלוח.
export default function OverviewItem({ to, search, item, past = false }) {
  return (
    <Link to={to} search={search} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/70">
      <div className={cn("min-w-0 flex-1", past && "opacity-70 grayscale")}>
        <LectureCardCompact item={{ ...item, contact: "", contactPhone: "" }} />
        {past && <span className="sr-only">הרצאה שעברה</span>}
      </div>
      <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
    </Link>
  );
}