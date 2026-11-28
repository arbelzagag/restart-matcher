import { Star, Phone, Mail } from "lucide-react";

export function LecturerCard({ lecturer, rank, footer, selected, compact, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border bg-card p-4 shadow-sm transition-all ${
        selected ? "border-primary ring-1 ring-primary/40" : "border-border hover:border-primary/40 hover:shadow-md"
      } ${onClick ? "cursor-pointer" : ""}`}
    >
      <div className="flex items-start gap-3">
        <RankBadge rank={rank} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-foreground">{lecturer.name}</h4>
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{lecturer.stage}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {lecturer.topics.map((t) => (
              <span key={t} className="rounded-full bg-accent px-2 py-0.5 text-[11px] text-accent-foreground">{t}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs">
        <div className="flex items-baseline gap-1">
          <span className="text-lg font-bold text-primary">{lecturer.lecturesDone}</span>
          <span className="text-muted-foreground">הרצאות שבוצעו</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-medium text-foreground">{lecturer.rating}</span>
        </div>
        {!compact && (
          <div className="mr-auto flex items-center gap-2 text-muted-foreground">
            <Phone className="h-3.5 w-3.5" />
            <Mail className="h-3.5 w-3.5" />
          </div>
        )}
      </div>
      {footer && <div className="mt-3 border-t border-border pt-3">{footer}</div>}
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
    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-1 ring-inset ${cls}`}>
      {rank}
    </div>
  );
}

export default LecturerCard;