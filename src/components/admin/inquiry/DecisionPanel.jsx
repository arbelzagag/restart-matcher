import { Loader2, ArrowLeft } from "lucide-react";
import CancelLectureButton from "@/components/admin/CancelLectureButton";

// לוח ההחלטה: העסקה, הצעד הבא, סיכום השיחה וביטול ההרצאה.
export default function DecisionPanel({ deal, clientNotes, notes, step, stepAction, onStep, busy, dirty, onSave, isNew, stageNum, opportunityId, invitedCount }) {
  return (
    <aside className="rise-anim space-y-7 lg:sticky lg:top-8" style={{ animationDelay: "0.15s" }}>
      <div className="hidden lg:block">{deal}</div>
      {clientNotes}
      {notes}

      <div className="pt-1">
        <div className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted-foreground">הצעד הבא</div>
        <h3 className="mt-1.5 text-[20px] font-bold text-foreground">{step.title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{step.desc}</p>
        {stepAction || (
          <button type="button" onClick={onStep} disabled={!!busy} className="btn-primary mt-5 h-12 w-full text-[15px]">
            {busy === step.key ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowLeft className="h-4 w-4" />}
            {step.label}
          </button>
        )}
        {dirty && step.key !== "continue" && step.key !== "create" && (
          <button type="button" onClick={onSave} disabled={!!busy} className="mt-2 w-full py-2 text-[14px] font-semibold text-primary transition-opacity hover:opacity-70 disabled:opacity-40">
            {busy === "save" ? "שומר…" : "שמירת שינויים"}
          </button>
        )}
      </div>

      {!isNew && opportunityId && stageNum < 6 && (
        <div className="border-t border-border/70 pt-5">
          <CancelLectureButton opportunityId={opportunityId} invitedCount={invitedCount} />
        </div>
      )}
    </aside>
  );
}