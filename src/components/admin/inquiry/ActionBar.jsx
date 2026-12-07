import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// אזור הפעולה: הצעד הבא האחד, הסיבה שחוסמת אם יש, ושמירה ידנית כשמשניים.
// sticky — נשאר בתחתית אזור העבודה כשגוללים; מבוטל כשהצעד כולל טופס משלו.
export default function ActionBar({ step, stepAction, onStep, busy, dirty, onSave, blockers = [], docked = true }) {
  const sticky = docked && !stepAction;
  return (
    <div
      className={cn(
        "z-20 rounded-2xl border border-border bg-card px-5 py-4 shadow-[0_8px_28px_rgba(18,54,59,0.10)]",
        sticky && "sticky bottom-4"
      )}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">הצעד הבא</div>
          <h3 className="mt-0.5 text-[17px] font-bold text-foreground">{step.title}</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{step.desc}</p>
          {blockers.length > 0 && step.key !== "continue" && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[12px] font-semibold text-board-match">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {blockers[0]}
            </p>
          )}
        </div>

        {!stepAction && (
          <div className="flex shrink-0 flex-col items-center gap-1">
            <button
              type="button"
              onClick={onStep}
              disabled={!!busy}
              className={cn("h-11 px-6 text-[15px]", step.key === "assign" ? "btn-secondary" : "btn-primary")}
            >
              {busy === step.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeft className="h-4 w-4" />}
              {step.label}
            </button>
            {dirty && step.key !== "continue" && step.key !== "create" && (
              <button
                type="button"
                onClick={onSave}
                disabled={!!busy}
                className="text-[12px] font-semibold text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
              >
                {busy === "save" ? "שומר…" : "שמירת שינויים"}
              </button>
            )}
          </div>
        )}
      </div>

      {stepAction && <div className="mt-3 border-t border-border/60 pt-1">{stepAction}</div>}
    </div>
  );
}