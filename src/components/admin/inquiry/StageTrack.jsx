import { Check, Loader2 } from "lucide-react";
import { STAGES, stageByNum } from "@/lib/stages";
import { FAMILY_ORDER, familyOf } from "@/lib/inquiry-stages";
import { cn } from "@/lib/utils";

// סרגל השלבים: למעלה שלוש קבוצות-העל בצבעי הלוח הראשי, ומתחתן ששת השלבים הממוספרים, מחוברים בקו.
// שלב שהושלם — ✓ בצבע הקבוצה · השלב הנוכחי — עיגול מלא · שלב עתידי — עיגול אפור מתאר.
// onSelect (אופציונלי) — אותם כללי מעבר בדיוק; pending — השלב שאליו עוברים כרגע.
// lockBefore — שלבים לתצוגה בלבד (הרצאה שהתקיימה: בלי חזרה חופשית לשלבים 1–4).
// action — הצעד הבא: כפתור אחד קבוע בקצה הסרגל, ומתחתיו שורה קצרה מה חסר או שהכול מוכן.
export default function StageTrack({ current, onSelect, busy, pending, lockBefore = 0, action }) {
  const canGo = (num) => !!onSelect && num >= lockBefore && (num <= 3 || num < current) && num !== current && !busy;

  return (
    <div className="rounded-2xl border border-border/70 bg-card px-5 py-3.5 shadow-[0_4px_18px_rgba(16,24,58,0.05)]" aria-busy={!!pending}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="grid min-w-0 flex-1 grid-cols-3 gap-2">
          {FAMILY_ORDER.map((f, gi) => {
            const steps = STAGES.slice(gi * 2, gi * 2 + 2);
            const active = steps.some((s) => s.num === current);
            const past = steps[1].num < current;
            return (
              <div key={f.key} className="min-w-0">
                <div className={cn("flex items-center gap-1.5 text-[12px] font-bold", f.text, !active && !past && "opacity-70")}>
                  <span aria-hidden="true" className={cn("h-1 w-4 shrink-0 rounded-full", f.dot)} />
                  <span className="truncate">{f.title}</span>
                  <span aria-hidden="true" className={cn("h-px flex-1 opacity-20", f.dot)} />
                </div>
                <ol className="mt-2 flex items-center">
                  {steps.map((s) => {
                    const fam = familyOf(s.num);
                    const state = s.num < current ? "done" : s.num === current ? "now" : "next";
                    const loading = pending === s.num;
                    const go = canGo(s.num);
                    return (
                      <li key={s.num} className="flex min-w-0 flex-1 items-center">
                        <button
                          type="button"
                          disabled={!go}
                          onClick={() => onSelect(s.num)}
                          aria-current={state === "now" ? "step" : undefined}
                          title={go ? `מעבר ל״${s.label}״` : undefined}
                          className="flex min-w-0 items-center gap-2 rounded-lg disabled:cursor-default enabled:hover:opacity-80"
                        >
                          <span
                            className={cn(
                              "flex shrink-0 items-center justify-center rounded-full font-bold tabular-nums transition-all",
                              state === "now" ? "h-[30px] w-[30px] text-[13.5px]" : "h-[26px] w-[26px] text-[12.5px]",
                              loading && "bg-primary/15 text-primary",
                              !loading && state === "now" && cn(fam.dot, "text-primary-foreground shadow-[0_0_0_4px_hsl(var(--accent))]"),
                              !loading && state === "done" && cn(fam.dot, "text-primary-foreground"),
                              !loading && state === "next" && "border-[1.5px] border-border bg-card text-muted-foreground"
                            )}
                          >
                            {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : state === "done" ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : s.num}
                          </span>
                          <span
                            className={cn(
                              "truncate text-[12.5px] leading-tight",
                              state === "now" && "font-bold text-foreground",
                              state === "done" && cn("font-semibold", fam.text),
                              state === "next" && "font-medium text-muted-foreground",
                              state === "now" ? "block" : "hidden md:block"
                            )}
                          >
                            {s.label}
                          </span>
                        </button>
                        {s.num < STAGES.length && (
                          <span aria-hidden="true" className={cn("mx-2 h-[2px] min-w-3 flex-1 rounded-full", s.num < current ? fam.dot : "bg-border")} />
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>

        {action && <div className="shrink-0 lg:border-s lg:border-border/70 lg:ps-5">{action}</div>}
      </div>

      {pending && (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-primary" role="status">
          <Loader2 className="h-3 w-3 animate-spin" /> עוברים ל״{stageByNum(pending).label}״…
        </p>
      )}
    </div>
  );
}
