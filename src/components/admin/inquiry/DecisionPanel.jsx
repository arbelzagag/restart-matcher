import { Loader2, ArrowLeft } from "lucide-react";
import StageMover from "./StageMover";
import CancelLectureButton from "@/components/admin/CancelLectureButton";

// לוח ההחלטה: כמה אושר, מה חסר, והפעולה האחת שחשובה עכשיו.
export default function DecisionPanel({ total, missing, step, onStep, busy, dirty, onSave, isNew, stageNum, onStage, opportunityId, invitedCount, moverHint }) {
  const done = total - missing.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <aside className="rise-anim space-y-7 lg:sticky lg:top-8" style={{ animationDelay: "0.15s" }}>
      <div>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">פרטי ההזמנה</span>
          <span className="text-[13px] font-semibold text-foreground">{done} מתוך {total} אושרו</span>
        </div>
        <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-border/70">
          <div className="h-full rounded-full bg-primary transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
        {missing.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <span key={m.key} className="rounded-full bg-muted px-2.5 py-1 text-[12px] font-medium text-muted-foreground">{m.label}</span>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-[13px] font-semibold text-primary">כל פרטי ההזמנה אושרו</p>
        )}
      </div>

      <div className="border-t border-border/70 pt-6">
        <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">הצעד הבא</div>
        <h3 className="mt-1.5 text-[20px] font-bold text-foreground">{step.title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{step.desc}</p>
        <button type="button" onClick={onStep} disabled={!!busy} className="btn-primary mt-5 h-12 w-full text-[15px]">
          {busy === step.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeft className="h-4 w-4" />}
          {step.label}
        </button>
        {dirty && step.key !== "continue" && step.key !== "create" && (
          <button type="button" onClick={onSave} disabled={!!busy} className="mt-2 w-full py-2 text-[14px] font-semibold text-primary transition-opacity hover:opacity-70 disabled:opacity-40">
            {busy === "save" ? "שומר…" : "שמירת שינויים"}
          </button>
        )}
      </div>

      {!isNew && stageNum <= 5 && <StageMover current={stageNum} onMove={onStage} busy={busy} hint={moverHint} />}
      {!isNew && opportunityId && stageNum < 6 && (
        <div className="border-t border-border/70 pt-5">
          <CancelLectureButton opportunityId={opportunityId} invitedCount={invitedCount} />
        </div>
      )}
    </aside>
  );
}