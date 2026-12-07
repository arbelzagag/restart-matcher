import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import FieldValue from "./FieldValue";

const STATE = {
  ok: { label: "אושר", cls: "border-primary/30 bg-accent text-primary" },
  review: { label: "לבירור", cls: "border-board-match/30 bg-board-match-soft text-board-match" },
};

// שדה בודד: תווית מעל הערך, ומצב האישור כחיווי קטן.
// בתצוגה — ערך כטקסט, וחיווי רק כשמשהו עוד לא אושר. בעריכה — אותו קלט ואותו סימון V.
export default function ChecklistRow({ field, value, has, confirmed, onToggle, error, fixed, required, wide, readOnly, children }) {
  const state = confirmed && has ? "ok" : has ? "review" : "empty";
  const showState = required && (!readOnly || state !== "ok");
  return (
    <div id={`field-${field.key}`} className={cn("min-w-0 scroll-mt-24", wide && "sm:col-span-2")}>
      <div className="mb-0.5 flex items-center gap-1.5">
        <span className="text-[12px] font-semibold text-muted-foreground">{field.label}</span>
        {showState && state === "empty" && (
          <span
            title="חסר"
            aria-label={`${field.label}: חסר`}
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive"
          />
        )}
        {showState && state !== "empty" && (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={state === "ok"}
            aria-label={`${field.label}: ${state === "ok" ? "סימון לבירור" : "סימון כמאושר"}`}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[11px] font-bold transition-colors",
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
      {readOnly ? <FieldValue field={field} value={value} /> : children}
      {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}