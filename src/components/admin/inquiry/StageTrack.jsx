import { Check, Loader2 } from "lucide-react";
import { STAGES, stageByNum } from "@/lib/stages";
import { FAMILY_ORDER, familyOf } from "@/lib/inquiry-stages";
import { cn } from "@/lib/utils";

// מחזור חיים של הפנייה (לא אשף מספרים): הושלם · נוכחי · טרם החל.
// הושלם = סימון, נוכחי = נקודה מלאה בצבע המשפחה, הבא = עיגול מקווקו עם נקודה חיוורת.
// onSelect (אופציונלי) — אותם כללי מעבר בדיוק; pending — השלב שאליו עוברים כרגע.
export default function StageTrack({ current, onSelect, busy, pending }) {
  const fam = familyOf(current);
  const progress = (current - 1) / (STAGES.length - 1);

  return (
    <div className="rounded-2xl border border-border/70 bg-card px-5 pb-3.5 pt-3" aria-busy={!!pending}>
      <div className="grid grid-cols-3 gap-2">
        {FAMILY_ORDER.map((f) => {
          const here = fam.key === f.key;
          return (
            <div
              key={f.key}
              className={cn(
                "rounded-lg px-2 py-1 text-center transition-all",
                f.soft,
                here ? cn("ring-1 ring-inset", f.ring) : "opacity-60"
              )}
            >
              <span className={cn("text-[13px] font-bold leading-tight", here ? f.text : "text-muted-foreground")}>
                {f.title}
              </span>
            </div>
          );
        })}
      </div>

      <div className="relative mt-3.5">
        <span className="absolute inset-x-[8.333%] top-[15px] h-[2px] rounded-full bg-border" />
        <span
          className={cn("absolute right-[8.333%] top-[15px] h-[2px] rounded-full transition-all duration-500", fam.dot)}
          style={{ width: `calc((100% - 16.666%) * ${progress})` }}
        />
        <ol className="relative grid grid-cols-6 items-start">
          {STAGES.map((s) => {
            const f = familyOf(s.num);
            const state = s.num < current ? "done" : s.num === current ? "now" : "next";
            const loading = pending === s.num;
            return (
              <li key={s.num} className="flex justify-center">
                <button
                  type="button"
                  disabled={!onSelect || (s.num > 3 && s.num >= current) || s.num === current || !!busy}
                  onClick={() => onSelect(s.num)}
                  aria-current={state === "now" ? "step" : undefined}
                  title={onSelect && (s.num <= 3 || s.num < current) && s.num !== current ? `מעבר ל״${s.label}״` : undefined}
                  className="flex flex-col items-center gap-1.5 disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "flex items-center justify-center rounded-full transition-all",
                      state === "now" ? "h-8 w-8" : "h-[26px] w-[26px]",
                      loading && "bg-primary/15 text-primary",
                      !loading && state === "now" && cn(f.dot, "text-primary-foreground shadow-[0_0_0_4px_hsl(var(--accent))]"),
                      !loading && state === "done" && cn(f.soft, f.text, "border", f.border),
                      !loading && state === "next" && "border border-dashed border-border bg-card"
                    )}
                  >
                    {loading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : state === "done" ? (
                      <Check className="h-3 w-3" strokeWidth={3} />
                    ) : state === "now" ? (
                      <span className="h-2 w-2 rounded-full bg-primary-foreground" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "max-w-[9rem] text-center text-[11px] leading-tight md:text-[12px]",
                      state === "now" && "font-bold text-foreground",
                      state === "done" && "font-semibold text-foreground/55",
                      state === "next" && "text-muted-foreground",
                      state === "now" ? "block" : "hidden md:block"
                    )}
                  >
                    {s.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {pending && (
        <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-primary" role="status">
          <Loader2 className="h-3 w-3 animate-spin" /> עוברים ל״{stageByNum(pending).label}״…
        </p>
      )}
    </div>
  );
}