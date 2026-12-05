import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STATE_TEXT = { ok: "אושר", pending: "ממתין לאישור", empty: "חסר" };

// שורה ברשימה: עיגול V (אישור מפורש), שם הפרט ומצבו, והשדה עצמו.
export default function ChecklistRow({ field, has, confirmed, onToggle, error, children }) {
  const state = confirmed && has ? "ok" : has ? "pending" : "empty";
  const note = state === "pending" && field.key === "fee" ? "הוזן · טרם אושר" : STATE_TEXT[state];
  return (
    <div className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-2 py-4 sm:grid-cols-[auto_8.5rem_1fr]">
      <button
        type="button"
        onClick={onToggle}
        disabled={!has}
        aria-pressed={state === "ok"}
        aria-label={`${field.label}: ${state === "ok" ? "בטל אישור" : "סמן כמאושר"}`}
        className={cn(
          "mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300 ease-out",
          state === "ok" && "border-primary bg-primary text-primary-foreground shadow-[0_0_0_4px_hsl(var(--accent))]",
          state === "pending" && "border-primary/60 bg-card text-primary hover:bg-accent",
          state === "empty" && "cursor-not-allowed border-dashed border-muted-foreground/40 bg-transparent"
        )}
      >
        <Check className={cn("h-3.5 w-3.5 transition-all duration-300", state === "ok" ? "scale-100 opacity-100" : "scale-50 opacity-0")} strokeWidth={3} />
      </button>
      <div className="pt-0.5">
        <div className="text-[14px] font-semibold text-foreground">{field.label}</div>
        <div className={cn("text-[12px] font-medium", state === "ok" ? "text-primary" : state === "pending" ? "text-muted-foreground" : "text-destructive/80")}>
          {note}
        </div>
      </div>
      <div className="col-start-2 sm:col-start-3">
        {children}
        {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
      </div>
    </div>
  );
}