import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminEditActivity } from "@/lib/activity-fns";
import { OUTCOMES, CLOSING_OUTCOMES, labelOf } from "@/lib/customer-activity";
import CancelReasonSelect from "@/components/admin/CancelReasonSelect";
import OutcomeChips from "./OutcomeChips";
import ReminderButton, { followupDate } from "./ReminderButton";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { useRemoveReminder } from "./EntryReminder";
import { actionErrorText } from "@/lib/action-error";

// תיקון תיעוד ישר בשורה: התוכן והמצב. סגירה או דחייה — המצב שלהן נשאר.
export default function ActivityEditor({ activity, opportunityId, onDone, ended = false }) {
  const closing = CLOSING_OUTCOMES.includes(activity.outcome) && activity.activity_type !== "internal_note";
  const type = activity.activity_type;
  const [outcome, setOutcome] = useState(OUTCOMES.find((o) => o.key === activity.outcome && !o.retired) ? activity.outcome : "");
  const [summary, setSummary] = useState(activity.summary || "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const edit = useServerFn(adminEditActivity);
  const qc = useQueryClient();
  const isNote = type === "internal_note";
  // כל חמשת המצבים. מעבר ל״לא רלוונטי״ / ״לחזור מאוחר יותר״ פועל כמו בתיעוד חדש (סגירה / דחייה).
  const options = OUTCOMES.filter((o) => !o.retired);
  const [followup, setFollowup] = useState({ choice: "none", date: "", time: "09:00" });
  const { reload } = useOpportunityStore();
  const toClosing = !closing && CLOSING_OUTCOMES.includes(outcome);
  // מעבר ל״לא רלוונטי״ סוגר את הפנייה — ואז חובה סיבה.
  const closes = toClosing && outcome === "not_relevant" && !ended;
  const removeReminder = useRemoveReminder(opportunityId);

  const submit = async () => {
    setError("");
    if (!summary.trim()) return setError("יש לכתוב את העדכון");
    if (!isNote && !closing && !outcome) return setError("יש לבחור מה המצב");
    if (closes && !reason) return setError("יש לבחור למה הפנייה נסגרת");
    setBusy(true);
    try {
      const when = followupDate(followup);
      if (outcome === "come_back_later" && !closing && !when) return setError("יש לבחור מתי לחזור ללקוח (תזכורת)");
      const res = await edit({ data: {
        activityId: activity.id, activity_type: type,
        outcome: closing ? activity.outcome : isNote ? "no_change" : outcome, summary: summary.trim(),
        ...(toClosing && when ? { followup: when, replaceFollowup: true } : {}),
        ...(closes ? { loss_reason: reason } : {}),
      } });
      if (!res) return setError("השמירה לא הגיעה לשרת. נסו שוב בעוד רגע");
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "השמירה נכשלה");
      await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
      if (toClosing) await reload();
      toast.success("התיעוד עודכן");
      onDone();
    } catch (e) {
      setError(actionErrorText(e, "השמירה נכשלה"));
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
      <div className="space-y-2">
        {closing ? (
          <p className="text-[11.5px] text-muted-foreground">המצב ״{labelOf(OUTCOMES, activity.outcome)}״ נשאר כמו שהוא</p>
        ) : isNote ? (
          <p className="text-[11.5px] text-muted-foreground">הערה פנימית לא משנה את מצב הטיפול</p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <OutcomeChips options={options} value={outcome} onChange={setOutcome} />
            {outcome === "come_back_later" && <ReminderButton value={followup} onChange={setFollowup} compact />}
          </div>
        )}
        {closes && <CancelReasonSelect value={reason} onChange={setReason} />}
        <div className="flex items-center justify-end gap-1.5">
          {activity.followup_at && (
            <button type="button" disabled={busy} onClick={async () => { setBusy(true); const ok = await removeReminder(activity); setBusy(false); if (ok) onDone(); }}
              className="me-auto text-[12px] font-medium text-muted-foreground underline-offset-2 hover:text-destructive hover:underline">
              הסרת התזכורת
            </button>
          )}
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
