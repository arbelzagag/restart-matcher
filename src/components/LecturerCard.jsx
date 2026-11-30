import { Link } from "@tanstack/react-router";
import { Star, Phone, Mail, MessageCircle } from "lucide-react";
import { ratingText } from "@/lib/live-data";

export function LecturerCard({ lecturer, rank, footer, selected, compact, onClick, to }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border bg-card p-5 transition-all ${
        selected ? "border-primary ring-1 ring-primary/40" : "border-border hover:border-primary/40"
      } ${onClick ? "cursor-pointer" : ""}`}
    >
      <div className="flex items-start gap-3">
        <RankBadge rank={rank} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[16px] font-bold text-foreground">
              {to ? (
                <Link to={to} onClick={(e) => e.stopPropagation()} className="transition-colors hover:text-primary hover:underline">
                  {lecturer.name}
                </Link>
              ) : (
                lecturer.name
              )}
            </h4>
            <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[13px] font-medium text-muted-foreground">{lecturer.stage}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {lecturer.topics.map((t) => (
              <span key={t} className="rounded-full bg-accent px-2.5 py-1 text-[13px] font-medium text-accent-foreground">{t}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-5 text-[14px]">
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-bold text-primary">{lecturer.lecturesDone}</span>
          <span className="text-muted-foreground">הרצאות</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-foreground">{ratingText(lecturer)}</span>
        </div>
        {!compact && (
          <div className="mr-auto flex items-center gap-3 text-muted-foreground">
            <Phone className="h-4 w-4" />
            <Mail className="h-4 w-4" />
            <MessageCircle className="h-4 w-4" />
          </div>
        )}
      </div>
      {footer && <div className="mt-4 border-t border-border pt-4">{footer}</div>}
    </div>
  );
}

function RankBadge({ rank }) {
  if (!rank) return null;
  const styles = {
    1: "bg-amber-100 text-amber-700 ring-amber-300",
    2: "bg-slate-100 text-slate-600 ring-slate-300",
    3: "bg-orange-100 text-orange-700 ring-orange-300",
  };
  const cls = styles[rank] || "bg-muted text-muted-foreground ring-border";
  return (
    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base font-bold ring-1 ring-inset ${cls}`}>
      {rank}
    </div>
  );
}

export default LecturerCard;