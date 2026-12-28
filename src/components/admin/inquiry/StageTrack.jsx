import { Check, ChevronLeft, Loader2 } from "lucide-react";
import { STAGES, stageByNum } from "@/lib/stages";
import { FAMILY_ORDER, familyOf } from "@/lib/inquiry-stages";
import { cn } from "@/lib/utils";

// סרגל השלבים: למעלה שלוש קבוצות-העל בצבעי הלוח הראשי — קו מקצה לקצה והשם במרכזו, מעל שני השלבים של הקבוצה.
// מתחתן ששת השלבים הממוספרים, וביניהם קו עם חץ עדין לכיוון השלב הבא.
// שלב שהושלם — ✓ בצבע הקבוצה · השלב הנוכחי — עיגול מלא · שלב עתידי — עיגול אפור מתאר.
// onSelect (אופציונלי) — אותם כללי מעבר בדיוק; pending — השלב שאליו עוברים כרגע.
// lockBefore — שלבים לתצוגה בלבד (הרצאה שהתקיימה: בלי חזרה חופשית לשלבים 1–4).
// action — שורת הצעד הבא מתחת לשלבים: מה המצב, וכפתור אחד קבוע בקצה.
export default function StageTrack({ current, onSelect, busy, pending, lockBefore = 0, action }) {
  const canGo = (num) => !!onSelect && num >= lockBefore && (num <= 3 || num < current) && num !== current && !busy;

  return (
    <div className="inq-cq rounded-2xl border border-border/70 bg-card px-4 py-3.5 sm:px-5 shadow-[0_4px_18px_rgba(16,24,58,0.05)]" aria-busy={!!pending}>
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {FAMILY_ORDER.map((f, gi) => {
            const steps = STAGES.slice(gi * 2, gi * 2 + 2);
            const active = steps.some((s) => s.num === current);
            const past = steps[1].num < current;
            return (
              <div key={f.key} className="min-w-0">
                <div className={cn("inq-fam flex items-center text-[12px] font-bold", f.text)}>
                  <span aria-hidden="true" className={cn("inq-fam-line h-[3px] flex-1 rounded-full", f.dot, !active && !past && "opacity-35")} />
                  <span className="whitespace-nowrap">{f.title}</span>
                  <span aria-hidden="true" className={cn("inq-fam-line h-[3px] flex-1 rounded-full", f.dot, !active && !past && "opacity-35")} />
                </div>
                <ol className="inq-steps mt-2.5 flex">
                  {steps.map((s, si) => {
                    const fam = familyOf(s.num);
                    const state = s.num < current ? "done" : s.num === current ? "now" : "next";
                    const loading = pending === s.num;
                    const go = canGo(s.num);
                    return (
                      <li key={s.num} className="inq-step relative flex min-w-0 flex-1 justify-center">
                        <button
                          type="button"
                          disabled={!go}
                          onClick={() => onSelect(s.num)}
                          aria-current={state === "now" ? "step" : undefined}
                          title={go ? `מעבר ל״${s.label}״` : undefined}
                          aria-label={`שלב ${s.num}: ${s.label}`}
                          className="inq-step-btn flex rounded-lg disabled:cursor-default enabled:hover:opacity-80"
                        >
                          <span className="flex h-[30px] shrink-0 items-center justify-center">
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
                          </span>
                          <span
                            className={cn(
                              "inq-step-label text-[12.5px] leading-tight",
                              state === "now" && "font-bold text-foreground",
                              state === "done" && cn("font-semibold", fam.text),
                              state === "next" && "font-medium text-muted-foreground"
                            )}
                          >
                            {s.label}
                          </span>
                        </button>
                        {s.num < STAGES.length && (
                          <span aria-hidden="true" className={cn("inq-step-line flex items-center", si === 1 && "inq-step-line-far", s.num < current ? fam.text : "text-muted-foreground/40")}>
                            <span className="h-[2px] min-w-0 flex-1 rounded-full bg-current" />
                            <ChevronLeft className="-ms-[9px] h-3.5 w-3.5 shrink-0" strokeWidth={2.5} />
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
      </div>

      {/* טלפון: אין מקום לשישה שמות — מוצג רק שם השלב הנוכחי, מתחת לעיגולים. */}
      <p className="inq-step-current mt-2 text-[13px] font-bold text-foreground">{stageByNum(current).label}</p>

      {action && <div className="mt-3 border-t border-border/60 pt-3">{action}</div>}

      {pending && (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-primary" role="status">
          <Loader2 className="h-3 w-3 animate-spin" /> עוברים ל״{stageByNum(pending).label}״…
        </p>
      )}
    </div>
  );
}
