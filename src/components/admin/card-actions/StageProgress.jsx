import { Check } from "lucide-react";
import { FLOW, FLOW_STEPS } from "@/lib/flow";

// רצועת התקדמות — מציגה את רצף השלבים ומדגישה את השלב הנוכחי בכל פופאפ.
// מבהירה לצוות איפה הם בתהליך ומה השלב הבא.
export function StageProgress({ currentStatus }) {
  const current = FLOW[currentStatus];
  const currentNum = current?.num || 1;

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between" dir="rtl">
        {FLOW_STEPS.map((step, i) => {
          const done = step.num < currentNum;
          const active = step.num === currentNum;
          return (
            <div key={step.status} className="flex flex-1 items-center">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : done
                    ? "bg-green-100 text-green-700"
                    : "bg-card text-muted-foreground border border-border"
                }`}
                title={step.short}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : step.num}
              </span>
              {i < FLOW_STEPS.length - 1 && (
                <span className={`mx-1 h-px flex-1 ${done ? "bg-green-300" : "bg-border"}`} />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 text-[13px] text-muted-foreground">
        <span className="font-bold text-foreground">שלב {current?.num} מתוך 5</span>
        {" — "}
        {current?.short}
      </div>
    </div>
  );
}

export default StageProgress;