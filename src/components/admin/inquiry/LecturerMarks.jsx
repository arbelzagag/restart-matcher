import { Sparkles } from "lucide-react";

// שני החיוויים הנפרדים של מרצה: העדפת הלקוח (כחול מרוסן) והמלצת המערכת (טורקיז עדין).
export function PreferredMark() {
  return (
    <span className="shrink-0 rounded-full bg-board-sales/10 px-2 py-px text-[11px] font-bold text-board-sales">
      מועדף על הלקוח
    </span>
  );
}

export function SystemMark() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.07] px-2 py-px text-[11px] font-bold text-primary">
      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
      המלצת המערכת
    </span>
  );
}