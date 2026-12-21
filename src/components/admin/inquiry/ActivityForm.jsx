import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminLogActivity } from "@/lib/activity-fns";
import { ACTIVITY_TYPES, OUTCOMES } from "@/lib/customer-activity";
import ChipChoice from "./ChipChoice";
import FollowupFields from "./FollowupFields";
import { pastDateError } from "@/lib/schedule-rules";
import FollowupReplaceConfirm from "./FollowupReplaceConfirm";

// טופס תיעוד חדש בתוך הפאנל. כל שמירה יוצרת רשומה חדשה; המתעד והמועד נשמרים אוטומטית.
export default function ActivityForm({ opportunityId, activeFollowup, onDone }) {
  const [type, setType] = useState("phone");
  const [outcome, setOutcome] = useState("");
  const [summary, setSummary] = useState("");
  const [withFollowup, setWithFollowup] = useState(false);
  const [followup, setFollowup] = useState({ date: "", time: "09:00", action: "" });
  const [conflict, setConflict] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useServerFn(adminLogActivity);
  const qc = useQueryClient();
  const isNote = type === "internal_note";

  // mode: undefined (ניסיון ראשון) · "replace" (אישור החלפת המעקב) · "keep" (שמירה בלי מעקב חדש).
  const submit = async (mode) => {
    setError("");
    if (!isNote && !outcome) return setError("יש לבחור את תוצאת הטיפול");
    if (!summary.trim()) return setError("יש לכתוב סיכום לפעילות");
    const sendFollowup = withFollowup && mode !== "keep";
    if (sendFollowup && (!followup.date || !followup.time || !followup.action.trim())) return setError("למעקב נדרשים תאריך, שעה ותיאור הפעולה");
    // מעקב לא נקבע לתאריך שכבר עבר.
    if (sendFollowup && pastDateError(followup.date)) return setError("אי אפשר לקבוע מעקב לתאריך שכבר עבר");
    if (sendFollowup && activeFollowup && mode !== "replace") return setConflict(activeFollowup);
    setBusy(true);
    try {
      const res = await log({ data: {
        id: opportunityId, activity_type: type, outcome: isNote ? "no_change" : outcome, summary: summary.trim(),
        followup: sendFollowup ? { ...followup, action: followup.action.trim() } : undefined,
        replaceFollowup: mode === "replace",
      } });
      if (res.conflict) return setConflict(res.conflict);
      if (res.saved || res.ok) await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "השמירה נכשלה");
      toast.success("התיעוד נשמר");
      onDone();
    } catch (e) {
      setError(e.message || "השמירה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-lg border border-primary/25 bg-accent/30 p-3">
      <ChipChoice label="סוג הפעילות" options={ACTIVITY_TYPES} value={type} onChange={setType} />
      {!isNote && <ChipChoice label="תוצאת הטיפול" options={OUTCOMES} value={outcome} onChange={setOutcome} />}
      <label className="block">
        <span className="text-[12px] font-semibold text-muted-foreground">סיכום הפעילות</span>
        <textarea
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          maxLength={4000}
          placeholder="מה נאמר, מה הוחלט ומה נשאר פתוח"
          className="mt-1 w-full resize-y rounded-lg border border-border bg-card px-2.5 py-2 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus-visible:outline-none"
        />
      </label>
      <FollowupFields on={withFollowup} setOn={setWithFollowup} value={followup} onChange={setFollowup} />

      {conflict ? (
        <FollowupReplaceConfirm current={conflict} busy={busy} onReplace={() => submit("replace")} onKeep={() => submit("keep")} onBack={() => setConflict(null)} />
      ) : (
        <div className="flex items-center gap-2 pt-0.5">
          <button type="button" disabled={busy} onClick={() => submit()} className="btn-primary !h-9 !px-4 !text-[14px]">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} שמירת התיעוד
          </button>
          <button type="button" disabled={busy} onClick={onDone} className="btn-ghost !h-9 !px-3 !text-[14px]">ביטול</button>
        </div>
      )}
      {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
    </div>
  );
}