import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STATE_TEXT = { ok: "אושר", review: "לבירור", empty: "חסר" };

// שורה ברשימה: עיגול V, שם הפרט ומצבו, והשדה עצמו.
// פרט מלא = V · ריק = חסר · הסרת V = לבירור (הערך נשמר). fixed = שדה חובה של מסלול הקליטה — מחוץ לצ׳קליסט.
export default function ChecklistRow({ field, has, confirmed, onToggle, error, fixed, compact, children }) {
  const state = confirmed && has ? "ok" : has ? "review" : "empty";
  return (
    <div className={cn("grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1", compact ? "py-3" : "gap-x-4 gap-y-2 py-4 sm:grid-cols-[auto_8.5rem_1fr]")}>
      {fixed ? (
        <span aria-hidden className="mt-0.5 flex h-6 w-6 items-center justify-center">
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
        </span>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          disabled={!has}
          aria-pressed={state === "ok"}
          aria-label={`${field.label}: ${state === "ok" ? "סימון לבירור" : "סימון כמאושר"}`}
          className={cn(
            "mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300 ease-out",
            state === "ok" && "border-primary bg-primary text-primary-foreground shadow-[0_0_0_4px_hsl(var(--accent))]",
            state === "review" && "border-chart-4/70 bg-card text-chart-4 hover:bg-accent",
            state === "empty" && "cursor-not-allowed border-dashed border-muted-foreground/40 bg-transparent"
          )}
        >
          <Check className={cn("h-3.5 w-3.5 transition-all duration-300", state === "ok" ? "scale-100 opacity-100" : "scale-50 opacity-0")} strokeWidth={3} />
        </button>
      )}
      <div className={cn("pt-0.5", compact && "flex items-baseline gap-2")}>
        <div className="text-[14px] font-semibold text-foreground">{field.label}</div>
        <div className={cn("text-[12px] font-medium",
          fixed ? (has ? "text-muted-foreground" : "text-destructive/80") : state === "ok" ? "text-primary" : state === "review" ? "text-chart-4" : "text-destructive/80")}>
          {fixed ? (has ? "שדה חובה בפנייה" : "חובה · חסר") : STATE_TEXT[state]}
        </div>
      </div>
      <div className={cn("col-start-2", !compact && "sm:col-start-3")}>
        {children}
        {error && <p className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
      </div>
    </div>
  );
}