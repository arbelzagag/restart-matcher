import { STAGES } from "@/lib/stages";
import { cn } from "@/lib/utils";

// רצף ששת השלבים — קו דק, השלב הנוכחי מודגש.
export default function StageTrack({ current }) {
  return (
    <ol className="flex items-center gap-0 overflow-x-auto pb-1">
      {STAGES.map((s, i) => {
        const state = s.num < current ? "done" : s.num === current ? "now" : "next";
        return (
          <li key={s.num} className="flex shrink-0 items-center">
            {i > 0 && <span className={cn("mx-2 h-px w-6 sm:w-10", s.num <= current ? "bg-primary/60" : "bg-border")} />}
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                  state === "now" && "bg-primary text-primary-foreground",
                  state === "done" && "bg-accent text-primary",
                  state === "next" && "border border-border text-muted-foreground"
                )}
              >
                {s.num}
              </span>
              <span className={cn("text-[13px]", state === "now" ? "font-bold text-foreground" : "hidden font-medium text-muted-foreground md:inline")}>
                {s.label}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}