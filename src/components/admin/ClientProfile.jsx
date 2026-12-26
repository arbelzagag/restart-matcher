import { topicLine } from "@/lib/topic-label";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { STAGES, stageByStatus } from "@/lib/stages";
import { OPPORTUNITY_STATUSES } from "@/lib/live-data";
import { ProfileGuidance } from "./profile/ProfileGuidance";
import { ProfileOrderDetails } from "./profile/ProfileOrderDetails";
import { ProfileLecturers } from "./profile/ProfileLecturers";
import { ProfileNotes } from "./profile/ProfileNotes";
import CompletedLectureForm from "./profile/CompletedLectureForm";
import CancelLectureButton from "./CancelLectureButton";

// תיק לקוח מלא — ניהול אחיד של פנייה מקצה לקצה.
export function ClientProfile({ opportunity: o, onUpdate }) {
  const navigate = useNavigate();

  if (!o) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-[16px] text-muted-foreground">ההזמנה לא נמצאה</p>
        <button onClick={() => navigate({ to: "/dashboard" })} className="btn-secondary mt-4">
          חזרה ללוח
        </button>
      </div>
    );
  }

  const stage = stageByStatus(o.status);
  const handleUpdate = (patch) => onUpdate(o.id, patch);

  return (
    <div className="mx-auto max-w-[1100px] px-8 py-8">
      {/* חזרה */}
      <button
        onClick={() => window.history.back()}
        className="mb-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" />
        חזרה
      </button>

      {/* כותרת קומפקטית */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-bold text-foreground">{o.org || o.contact || "פנייה"}</h1>
            <StatusBadge status={o.status} />
          </div>
          <p className="mt-1.5 text-[16px] text-muted-foreground">{o.contact} · {topicLine(o.topic)}</p>
        </div>
        {o.boardState === "open" && o.opStatus !== "completed" && (
          <CancelLectureButton opportunityId={o.id} invitedCount={(o.invited || []).filter((r) => r.sendStatus !== "draft").length} className="mt-2" />
        )}
      </div>

      {/* סרגל שלבים */}
      <Stepper current={o.status} />

      {/* מה נדרש עכשיו */}
      <div className="mt-6">
        <ProfileGuidance opportunity={o} />
      </div>

      {/* תיעוד שיחות — מתחת לשלבי התיק */}
      <div className="mt-6">
        <ProfileNotes opportunity={o} onUpdate={handleUpdate} />
      </div>

      {/* גוף העמוד */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* עיקרי */}
        <div className="space-y-6 lg:col-span-2">
          {o.opStatus === "completed" && <CompletedLectureForm opportunity={o} onUpdate={handleUpdate} />}
          <ProfileOrderDetails opportunity={o} onUpdate={handleUpdate} />
          <ProfileLecturers opportunity={o} onUpdate={handleUpdate} />
        </div>

        {/* צד */}
        <div className="space-y-6">
          <StageTimeline status={o.status} />
        </div>
      </div>
    </div>
  );
}

function Stepper({ current }) {
  const idx = OPPORTUNITY_STATUSES.indexOf(current);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1">
      {STAGES.map((stage, i) => {
        const active = i <= idx;
        return (
          <div key={stage.num} className="flex items-center gap-1">
            <span
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 font-semibold text-[14px] transition-colors"
              style={{
                height: 32,
                color: active ? `hsl(${stage.fg})` : "hsl(var(--muted-foreground))",
                background: active ? `hsl(${stage.bg})` : "hsl(var(--muted))",
              }}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full text-[13px] font-bold"
                style={{
                  background: active ? `hsl(${stage.fg})` : "hsl(var(--muted-foreground))",
                  color: "#fff",
                }}
              >
                {stage.num}
              </span>
              {stage.label}
            </span>
            {i < STAGES.length - 1 && <span className="text-muted-foreground">←</span>}
          </div>
        );
      })}
    </div>
  );
}

function StageTimeline({ status }) {
  const currentIdx = OPPORTUNITY_STATUSES.indexOf(status);
  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-5 w-5 text-primary" />
        <h2 className="text-[20px] font-bold text-foreground">שלבי התיק</h2>
      </div>
      <ol className="mt-4 space-y-3">
        {OPPORTUNITY_STATUSES.map((s, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          const stage = stageByStatus(s);
          return (
            <li key={s} className="flex items-center gap-3">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold"
                style={
                  active
                    ? { background: `hsl(${stage.fg})`, color: "#fff" }
                    : done
                    ? { background: `hsl(${stage.fg})`, color: "#fff" }
                    : { background: "hsl(var(--muted))", color: "hsl(var(--muted-foreground))" }
                }
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </span>
              <span
                className={`text-[15px] ${
                  active ? "font-bold text-foreground" : done ? "font-medium text-foreground" : "text-muted-foreground"
                }`}
              >
                {stage.label}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default ClientProfile;