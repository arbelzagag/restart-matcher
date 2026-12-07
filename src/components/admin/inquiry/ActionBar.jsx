import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// סרגל הפעולה: כפתור «המשך» אחד בלבד.
// כשלא ניתן להתקדם — חיווי קצר ובתוך העמוד (לא חלון), והשדות עצמם מסמנים מה חסר.
export default function ActionBar({ label, onStep, busy, dirty, onSave, hint, stepAction, docked = true }) {
  const sticky = docked && !stepAction;
  return (
    <div
      className={cn(
        "z-20 rounded-xl border border-border bg-card px-3 py-2 shadow-[0_6px_20px_rgba(18,54,59,0.08)]",
        sticky && "sticky bottom-4"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        {hint ? (
          <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold leading-snug text-destructive" role="status">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{hint}</span>
          </p>
        ) : (
          <span className="min-w-0" />
        )}

        <div className="flex shrink-0 items-center gap-3">
          {dirty && (
            <button
              type="button"
              onClick={onSave}
              disabled={!!busy}
              className="text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
            >
              {busy === "save" ? "שומר…" : "שמירת שינויים"}
            </button>
          )}
          {!stepAction && (
            <button type="button" onClick={onStep} disabled={!!busy} className="btn-primary h-10 px-5 text-[14px]">
              {busy === "continue" || busy === "create" || busy === "call_done" || busy === "advance" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowLeft className="h-4 w-4" />
              )}
              {label}
            </button>
          )}
        </div>
      </div>

      {stepAction && <div className="mt-2 border-t border-border/60 pt-2">{stepAction}</div>}
    </div>
  );
}