import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// סרגל הפעולה: כפתור «המשך» אחד בלבד.
// כשלא ניתן להתקדם — חיווי קצר ובתוך העמוד (לא חלון), והשדות עצמם מסמנים מה חסר.
// צמוד לתחתית החלון בגלילה (גם כשרשימת המרצים ארוכה), דק ושקוף-למחצה כדי לא להסתיר תוכן.
// בלי פעולת המשך (למשל בשלב השיבוץ — השיבוץ עצמו בכרטיס המרצה) מוצגים רק החיווי והשמירה.
export default function ActionBar({ label, onStep, busy, dirty, onSave, hint, stepAction }) {
  if (!label && !stepAction && !hint && !dirty) return null;
  const sticky = !stepAction;
  return (
    <div
      className={cn(
        "z-20 rounded-xl border border-border bg-card/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(18,54,59,0.10)] backdrop-blur-sm",
        sticky && "sticky bottom-3"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        {hint ? (
          <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] font-semibold leading-snug text-signal-urgent" role="status">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-2">{hint}</span>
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
          {!stepAction && label && (
            <button type="button" onClick={onStep} disabled={!!busy} className="btn-primary h-9 px-4 text-[13.5px]">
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