import { Star } from "lucide-react";

export function LecturerProfileCard({ lecturer }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-lg font-semibold text-primary">
          {lecturer.name.charAt(0)}
        </div>
        <div>
          <div className="font-semibold text-foreground">{lecturer.name}</div>
          <div className="text-xs text-muted-foreground">{lecturer.stage}</div>
        </div>
        <div className="mr-auto flex items-center gap-1 text-sm">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span className="font-medium text-foreground">{lecturer.rating}</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {lecturer.topics.map((t) => (
          <span key={t} className="rounded-full bg-accent px-2.5 py-1 text-xs text-accent-foreground">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

export default LecturerProfileCard;