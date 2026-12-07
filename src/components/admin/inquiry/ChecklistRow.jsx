import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STATE = {
  ok: { label: "אושר", cls: "border-primary/30 bg-accent text-primary" },
  review: { label: "לבירור", cls: "border-board-match/30 bg-board-match-soft text-board-match" },
  empty: { label: "חסר", cls: "border-dashed border-border text-muted-foreground" },
};

// שדה בודד: תווית מעל הערך, ומצב האישור כתגית קטנה שנלחצת לסימון V.
// חסר · לבירור · אושר — אותה משמעות ואותה התנהגות של מנגנון האישור הקיים.
export default function ChecklistRow({ field, has, confirmed, onToggle, error, fixed, required, wide, children }) {
  const state = confirmed && has ? "ok" : has ? "review" : "empty";
  return (
    <div className={cn("min-w-0", wide && "sm:col-span-2")}>
      <div className="mb-1 flex items-center gap-1.5">
        <span className="text-[12px] font-semibold text-muted-foreground">{field.label}</span>
        {required && (
          <button
            type="button"
            onClick={onToggle}
            disabled={!has}
            aria-pressed={state === "ok"}
            aria-label={`${field.label}: ${state === "ok" ? "סימון לבירור" : "סימון כמאושר"}`}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[11px] font-bold transition-colors disabled:cursor-default",
              STATE[state].cls
            )}
          >
            {state === "ok" && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            {STATE[state].label}
          </button>
        )}
        {!required && fixed && state === "empty" && (
          <span className="rounded-full border border-dashed border-border px-1.5 py-px text-[11px] font-bold text-muted-foreground">
            חסר
          </span>
        )}
      </div>
      {children}
      {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}