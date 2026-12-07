import { Sparkles, Star } from "lucide-react";

// שני החיוויים הנפרדים של מרצה: העדפת הלקוח (כחול מרוסן) והמלצת המערכת (טורקיז עדין).
export function PreferredMark() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-board-sales/25 bg-board-sales/[0.06] px-1.5 py-px text-[11px] font-bold text-board-sales">
      <Star className="h-2.5 w-2.5" aria-hidden="true" />
      מועדף על הלקוח
    </span>
  );
}

export function SystemMark() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.06] px-1.5 py-px text-[11px] font-bold text-primary">
      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
      המלצת המערכת
    </span>
  );
}