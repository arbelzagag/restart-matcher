import { ArrowLeft, CheckCircle2, Loader2, Lock } from "lucide-react";

const STEP_BUSY = ["continue", "create", "call_done", "advance", "send"];

// שורת הצעד הבא, מתחת לסרגל השלבים: מימין המצב — ✓ אפשר להתקדם, או 🔒 מה חסר (כל פרט לחיץ) —
// ובקצה השמאלי כפתור אחד, תמיד באותו מקום. שינויים שלא נשמרו — קישור שקט לשמירה ליד הכפתור.
// label ריק (למשל בשיבוץ, שנעשה מכרטיס המרצה) — רק שורת המצב.
export default function NextStep({ label, onStep, busy, hint, note, dirty, onSave }) {
  if (!label && !hint && !note && !dirty) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1 basis-[240px]">
        {hint ? (
          <p className="flex items-start gap-1.5 text-[12.5px] font-semibold leading-snug text-signal-urgent" role="status">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{hint}</span>
          </p>
        ) : note ? (
          <p className="flex items-start gap-1.5 text-[12.5px] font-medium leading-snug text-muted-foreground">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal-ok" aria-hidden="true" />
            <span>{note}</span>
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-3 max-sm:w-full max-sm:justify-end">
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
        {label && (
          <button type="button" onClick={onStep} disabled={!!busy} className="btn-primary h-10 justify-center px-5 text-[14px] max-sm:flex-1">
            {STEP_BUSY.includes(busy) ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeft className="h-4 w-4" />}
            {label}
          </button>
        )}
      </div>
    </div>
  );
}
