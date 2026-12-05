import { Loader2 } from "lucide-react";
import { STAGES, stageByNum } from "@/lib/stages";
import { cn } from "@/lib/utils";

// רצף ששת השלבים — קו דק, השלב הנוכחי מודגש.
// onSelect (אופציונלי) — שלבים 1–3 לחיצים למעבר ידני.
// pending — השלב שאליו עוברים כרגע: מסתובב ומוצג כיתוב ״עוברים ל…״.
export default function StageTrack({ current, onSelect, busy, pending }) {
  return (
    <div className="space-y-2">
      <ol className="flex items-center gap-0 overflow-x-auto pb-1" aria-busy={!!pending}>
        {STAGES.map((s, i) => {
          const state = s.num < current ? "done" : s.num === current ? "now" : "next";
          const loading = pending === s.num;
          return (
            <li key={s.num} className="flex shrink-0 items-center">
              {i > 0 && <span className={cn("mx-2 h-px w-6 sm:w-10", s.num <= current ? "bg-primary/60" : "bg-border")} />}
              <button
                type="button"
                disabled={!onSelect || (s.num > 3 && s.num >= current) || s.num === current || !!busy}
                onClick={() => onSelect(s.num)}
                title={onSelect && (s.num <= 3 || s.num < current) && s.num !== current ? `מעבר ל״${s.label}״` : undefined}
                className="flex items-center gap-2 rounded-full transition-opacity enabled:hover:opacity-70 disabled:cursor-default"
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                    loading && "bg-primary/15 text-primary",
                    !loading && state === "now" && "bg-primary text-primary-foreground",
                    !loading && state === "done" && "bg-accent text-primary",
                    !loading && state === "next" && "border border-border text-muted-foreground"
                  )}
                >
                  {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : s.num}
                </span>
                <span className={cn("text-[13px]", loading ? "inline font-bold text-primary" : state === "now" ? "font-bold text-foreground" : "hidden font-medium text-muted-foreground md:inline")}>
                  {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {pending && (
        <p className="flex items-center gap-1.5 text-[12px] font-semibold text-primary" role="status">
          <Loader2 className="h-3 w-3 animate-spin" /> עוברים ל״{stageByNum(pending).label}״…
        </p>
      )}
    </div>
  );
}