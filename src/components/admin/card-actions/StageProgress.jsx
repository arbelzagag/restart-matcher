import { Check } from "lucide-react";
import { STAGES, stageByStatus } from "@/lib/stages";
import { STAGE_GUIDES } from "@/lib/stage-guides";

// רצועת התקדמות — ששת שלבי הליבה, עם השלב הנוכחי ומטרתו.
export function StageProgress({ currentStatus }) {
  const current = stageByStatus(currentStatus);

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between" dir="rtl">
        {STAGES.map((step, i) => {
          const done = step.num < current.num;
          const active = step.num === current.num;
          return (
            <div key={step.status} className="flex flex-1 items-center last:flex-none">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors ${
                  active ? "bg-primary text-primary-foreground" : done ? "bg-green-100 text-green-700" : "border border-border bg-card text-muted-foreground"
                }`}
                title={step.label}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : step.num}
              </span>
              {i < STAGES.length - 1 && <span className={`mx-1 h-px flex-1 ${done ? "bg-green-300" : "bg-border"}`} />}
            </div>
          );
        })}
      </div>
      <div className="mt-2 text-[13px] text-muted-foreground">
        <span className="font-bold text-foreground">שלב {current.num} מתוך {STAGES.length} · {current.label}</span>
        {" — "}
        {STAGE_GUIDES[current.status]?.goal}
      </div>
    </div>
  );
}

export default StageProgress;