import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminLogActivity } from "@/lib/activity-fns";
import { OUTCOMES, CLOSING_OUTCOMES } from "@/lib/customer-activity";
import { useOpportunityStore } from "@/lib/opportunityStore";
import ActivityTypeIcons from "./ActivityTypeIcons";
import OutcomeChips from "./OutcomeChips";
import FollowupFields from "./FollowupFields";
import FollowupReplaceConfirm from "./FollowupReplaceConfirm";

// ״כתוב עדכון…״ — שורה אחת סגורה; בלחיצה נפתח לכתיבה, ומתחת: מה המצב עכשיו (המצב הנוכחי מסומן מראש),
// סוג הפעילות כאייקונים קטנים, ומעקב. כל שמירה יוצרת רשומה חדשה; המתעד והמועד נשמרים אוטומטית.
export default function ActivityForm({ opportunityId, activeFollowup, canClose = false, currentOutcome = "" }) {
  const [open, setOpen] = useState(false);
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
  const { reload } = useOpportunityStore();
  const isNote = type === "internal_note";
  // ״לחזור מאוחר יותר״ ו״לא רלוונטי״ מוצעות רק בשלבי הבירור, לפני שהפנייה הוזמנה.
  const outcomes = OUTCOMES.filter((o) => !o.retired && (canClose || !CLOSING_OUTCOMES.includes(o.key)));
  const startOutcome = outcomes.some((o) => o.key === currentOutcome) && !CLOSING_OUTCOMES.includes(currentOutcome) ? currentOutcome : "";
  const openComposer = () => { setOutcome(startOutcome); setOpen(true); };
  const close = () => {
    setOpen(false); setType("phone"); setOutcome(""); setSummary(""); setWithFollowup(false);
    setFollowup({ date: "", time: "09:00", action: "" }); setConflict(null); setError("");
  };
  const comeBack = outcome === "come_back_later";
  const chooseOutcome = (key) => {
    setOutcome(key);
    // לחזור מאוחר יותר: המעקב הוא מועד החזרה, ולכן הוא נפתח אוטומטית.
    if (key === "come_back_later") { setWithFollowup(true); setFollowup((f) => ({ ...f, action: f.action || "לחזור ללקוח" })); }
  };

  // mode: undefined (ניסיון ראשון) · "replace" (אישור החלפת המעקב) · "keep" (שמירה בלי מעקב חדש).
  const submit = async (mode) => {
    setError("");
    if (!summary.trim()) return setError("יש לכתוב את העדכון");
    if (!isNote && !outcome) return setError("יש לבחור מה המצב עכשיו");
    const sendFollowup = (withFollowup || comeBack) && mode !== "keep";
    if (sendFollowup && (!followup.date || !followup.time || !followup.action.trim())) return setError("למעקב נדרשים תאריך, שעה ותיאור הפעולה");
    if (sendFollowup && activeFollowup && mode !== "replace" && !comeBack) return setConflict(activeFollowup);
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
      // סגירה או דחייה מוציאות את הפנייה מהלוח — מרעננים אותו.
      if (CLOSING_OUTCOMES.includes(outcome)) await reload();
      toast.success("התיעוד נשמר");
      close();
    } catch (e) {
      setError(e.message || "השמירה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={openComposer}
        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-start text-[13.5px] text-muted-foreground/70 transition-colors hover:border-primary/40"
      >
        כתוב עדכון…
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-primary/40 bg-card">
      <textarea
        autoFocus
        rows={3}
        value={summary}
        onChange={(e) => setSummary(e.target.value)}
        maxLength={4000}
        placeholder="מה נאמר, מה הוחלט ומה נשאר פתוח"
        aria-label="העדכון"
        className="block w-full resize-y rounded-t-lg bg-transparent px-3 py-2 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus-visible:outline-none"
      />
      <div className="space-y-2.5 border-t border-border/70 px-3 py-2.5">
        {!isNote && <OutcomeChips options={outcomes} value={outcome} onChange={chooseOutcome} />}
        {isNote && <p className="text-[11.5px] text-muted-foreground">הערה פנימית לא משנה את מצב הטיפול</p>}
        {(withFollowup || comeBack) && <FollowupFields on hideToggle value={followup} onChange={setFollowup} />}

        {conflict ? (
          <FollowupReplaceConfirm current={conflict} busy={busy} onReplace={() => submit("replace")} onKeep={() => submit("keep")} onBack={() => setConflict(null)} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <ActivityTypeIcons value={type} onChange={setType} />
              <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
              <button
                type="button"
                onClick={() => setWithFollowup((v) => !v)}
                aria-pressed={withFollowup || comeBack}
                className={`inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[12px] font-medium transition-colors ${withFollowup || comeBack ? "bg-accent text-primary" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"}`}
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" /> מעקב
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" disabled={busy} onClick={close} className="btn-ghost !h-8 !px-3 !text-[13px]">ביטול</button>
              <button type="button" disabled={busy} onClick={() => submit()} className="btn-primary !h-8 !px-4 !text-[13px]">
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} שמירה
              </button>
            </div>
          </div>
        )}
        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </div>
  );
}
