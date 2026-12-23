import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminEditActivity } from "@/lib/activity-fns";
import { OUTCOMES, CLOSING_OUTCOMES, labelOf } from "@/lib/customer-activity";
import ActivityTypeIcons from "./ActivityTypeIcons";
import OutcomeChips from "./OutcomeChips";

// תיקון תיעוד ישר בשורה: התוכן, המצב וסוג הפעילות. סגירה או דחייה — המצב שלהן נשאר.
export default function ActivityEditor({ activity, opportunityId, onDone }) {
  const closing = CLOSING_OUTCOMES.includes(activity.outcome) && activity.activity_type !== "internal_note";
  const [type, setType] = useState(activity.activity_type);
  const [outcome, setOutcome] = useState(OUTCOMES.find((o) => o.key === activity.outcome && !o.retired) ? activity.outcome : "");
  const [summary, setSummary] = useState(activity.summary || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const edit = useServerFn(adminEditActivity);
  const qc = useQueryClient();
  const isNote = type === "internal_note";
  const options = OUTCOMES.filter((o) => !o.retired && !CLOSING_OUTCOMES.includes(o.key));

  const submit = async () => {
    setError("");
    if (!summary.trim()) return setError("יש לכתוב את העדכון");
    if (!isNote && !closing && !outcome) return setError("יש לבחור מה המצב");
    setBusy(true);
    try {
      const res = await edit({ data: {
        activityId: activity.id, activity_type: closing ? activity.activity_type : type,
        outcome: closing ? activity.outcome : isNote ? "no_change" : outcome, summary: summary.trim(),
      } });
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "השמירה נכשלה");
      await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
      toast.success("התיעוד עודכן");
      onDone();
    } catch (e) {
      setError(e.message || "השמירה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-1 space-y-2 rounded-lg border border-primary/40 bg-card p-2.5">
      <textarea
        autoFocus
        rows={2}
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
        maxLength={4000}
        aria-label="העדכון"
        className="block w-full resize-y rounded-md bg-transparent text-[13.5px] leading-relaxed text-foreground focus:outline-none focus-visible:outline-none"
      />
      {closing ? (
        <p className="text-[11.5px] text-muted-foreground">המצב ״{labelOf(OUTCOMES, activity.outcome)}״ נשאר כמו שהוא</p>
      ) : isNote ? (
        <p className="text-[11.5px] text-muted-foreground">הערה פנימית לא משנה את מצב הטיפול</p>
      ) : (
        <OutcomeChips options={options} value={outcome} onChange={setOutcome} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {closing ? <span /> : <ActivityTypeIcons value={type} onChange={setType} />}
        <div className="flex items-center gap-1.5">
          <button type="button" disabled={busy} onClick={onDone} className="btn-ghost !h-8 !px-3 !text-[13px]">ביטול</button>
          <button type="button" disabled={busy} onClick={submit} className="btn-primary !h-8 !px-4 !text-[13px]">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} שמירה
          </button>
        </div>
      </div>
      {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
    </div>
  );
}
