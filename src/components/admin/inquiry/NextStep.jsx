import { ArrowLeft, CheckCircle2, Loader2, Lock } from "lucide-react";

const STEP_BUSY = ["continue", "create", "call_done", "advance", "send"];

// הצעד הבא בקצה סרגל השלבים: כפתור אחד, ומתחתיו שורה אחת —
// 🔒 מה חסר (כל פרט לחיץ) או ✓ מה המצב. שינויים שלא נשמרו — קישור שקט לשמירה.
// label ריק (למשל בשיבוץ, שנעשה מכרטיס המרצה) — רק שורת המצב.
export default function NextStep({ label, onStep, busy, hint, note, dirty, onSave }) {
  if (!label && !hint && !note && !dirty) return null;
  return (
    <div className="flex min-w-[220px] max-w-[300px] flex-col items-stretch gap-1.5">
      {label && (
        <button type="button" onClick={onStep} disabled={!!busy} className="btn-primary h-10 justify-center px-4 text-[14px]">
          {STEP_BUSY.includes(busy) ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeft className="h-4 w-4" />}
          {label}
        </button>
      )}
      {hint ? (
        <p className="flex items-start gap-1.5 text-[12px] font-semibold leading-snug text-signal-urgent" role="status">
          <Lock className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="line-clamp-3">{hint}</span>
        </p>
      ) : note ? (
        <p className="flex items-start gap-1.5 text-[12px] font-medium leading-snug text-muted-foreground">
          <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0 text-signal-ok" aria-hidden="true" />
          <span className="line-clamp-3">{note}</span>
        </p>
      ) : null}
      {dirty && (
        <button
          type="button"
          onClick={onSave}
          disabled={!!busy}
          className="self-start text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
        >
          {busy === "save" ? "שומר…" : "שמירת שינויים"}
        </button>
      )}
    </div>
  );
}
