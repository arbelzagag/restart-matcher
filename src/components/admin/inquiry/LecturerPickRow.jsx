import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark, SystemMark } from "./LecturerMarks";
import RankDetails from "./RankDetails";

// שורת מועמד לפנייה: בחירה מסומנת, מקור ההמלצה, וההסבר שמאחוריה.
// source: "customer" (העדפת הלקוח) · "system" (המלצת המערכת) · null (שאר המאגר).
export default function LecturerPickRow({ lecturer, selected, onToggle, source, rank }) {
  const system = source === "system";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-right transition-colors",
        selected
          ? "border-primary bg-accent/40"
          : system
          ? "border-primary/25 bg-card shadow-[inset_3px_0_0_hsl(var(--primary)/0.35)] hover:border-primary/45"
          : "border-border/80 bg-card hover:border-primary/40"
      )}
    >
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
          selected ? "border-primary bg-primary text-primary-foreground" : "border-primary/40 bg-card"
        )}
      >
        {selected && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      <LecturerThumb lecturer={lecturer} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-[15px] font-semibold text-foreground">{lecturer.name}</span>
          {source === "customer" ? <PreferredMark /> : system ? <SystemMark /> : null}
        </span>
        {rank && <RankDetails rank={rank} />}
      </span>
    </button>
  );
}