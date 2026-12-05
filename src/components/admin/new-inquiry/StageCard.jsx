import { Target, ListChecks, AlertCircle, CheckCircle2 } from "lucide-react";
import { STAGES } from "@/lib/stages";
import { STAGE_GUIDES } from "@/lib/stage-guides";

// כרטיס השלב הנוכחי: מטרה, החלטה, ומה עוד חסר (מתעדכן תוך כדי מילוי).
export default function StageCard({ missing }) {
  const stage = STAGES[0];
  const guide = STAGE_GUIDES[stage.status];
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-[17px] font-bold text-primary-foreground">
          {stage.num}
        </span>
        <div>
          <div className="text-[12.5px] text-muted-foreground">שלב {stage.num} מתוך {STAGES.length} · ממתין לך</div>
          <div className="text-[18px] font-bold text-foreground">{stage.label}</div>
        </div>
      </div>
      <div className="flex items-start gap-2 text-[15px] font-bold text-foreground">
        <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {guide.goal}
      </div>
      <div className="flex items-start gap-2 text-[14px] text-muted-foreground">
        <ListChecks className="mt-0.5 h-4 w-4 shrink-0" />
        <span><b className="text-foreground">ההחלטה:</b> {guide.decision}</span>
      </div>
      {missing.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[13px] font-bold text-amber-700">
            <AlertCircle className="h-4 w-4" /> חסר:
          </span>
          {missing.map((m) => (
            <span key={m.key} className="rounded-full border border-amber-200 bg-card px-2.5 py-0.5 text-[12.5px] text-amber-700">
              {m.label}
            </span>
          ))}
        </div>
      ) : (
        <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-green-700">
          <CheckCircle2 className="h-4 w-4" /> כל הפרטים לשלב הזה הושלמו
        </div>
      )}
    </div>
  );
}