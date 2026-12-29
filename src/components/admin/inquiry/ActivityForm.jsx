import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminLogActivity } from "@/lib/activity-fns";
import { pastDateError } from "@/lib/schedule-rules";
import { OUTCOMES, CLOSING_OUTCOMES } from "@/lib/customer-activity";
import { useOpportunityStore } from "@/lib/opportunityStore";
import CancelReasonSelect from "@/components/admin/CancelReasonSelect";
import OutcomeChips from "./OutcomeChips";
import ReminderButton, { followupDate } from "./ReminderButton";
import FollowupReplaceConfirm from "./FollowupReplaceConfirm";
import { actionErrorText } from "@/lib/action-error";

const NO_FOLLOWUP = { choice: "none", date: "", time: "09:00" };

// ״כתוב עדכון…״ — שורה אחת סגורה; בלחיצה נפתח לכתיבה, ומתחת: מה המצב עכשיו (המצב הנוכחי מסומן מראש)
// ותזכורת (פעמון קטן ליד השמירה, לא חובה). העדכון עצמו הוא גם תיאור המעקב. כל שמירה יוצרת רשומה חדשה; המתעד והמועד נשמרים אוטומטית.
export default function ActivityForm({ opportunityId, activeFollowup, stage = 1, currentOutcome = "", autoOpen = false }) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState("");
  const [summary, setSummary] = useState("");
  const [reason, setReason] = useState("");
  const [followup, setFollowup] = useState(NO_FOLLOWUP);
  const [conflict, setConflict] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useServerFn(adminLogActivity);
  const qc = useQueryClient();
  const { reload } = useOpportunityStore();
  // כל חמשת המצבים — בכל השלבים. מה שקורה אחרי הבחירה (סגירה, דחייה, תזכורת בלבד) — בשרת לפי השלב.
  const outcomes = OUTCOMES.filter((o) => !o.retired);
  const startOutcome = outcomes.some((o) => o.key === currentOutcome) && !CLOSING_OUTCOMES.includes(currentOutcome) ? currentOutcome : "";
  const openComposer = () => { setOutcome(startOutcome); setOpen(true); };
  const opened = useRef(false);
  useEffect(() => {
    if (!autoOpen || opened.current) return;
    opened.current = true;
    openComposer();
  }, [autoOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => {
    setOpen(false); setOutcome(""); setSummary(""); setReason(""); setFollowup(NO_FOLLOWUP); setConflict(null); setError("");
  };
  const comeBack = outcome === "come_back_later";
  const ended = stage >= 6;
  // ״לא רלוונטי״ סוגר את הפנייה (לא אחרי שההרצאה הסתיימה) — ואז חובה סיבה.
  const closes = outcome === "not_relevant" && !ended;
  const hint = outcome === "not_relevant"
    ? ended ? "נרשם בתיעוד בלבד · ההרצאה שהתקיימה לא משתנה" : stage >= 3 ? "הפנייה תיסגר, והמרצים שקיבלו בקשה יקבלו הודעה" : "הפנייה תיסגר"
    : comeBack
      ? ended ? "תזכורת לחזור ללקוח · חובה לבחור מתי" : stage >= 3 ? "הפנייה תעבור ל״לחזור אליהם״, והבקשות למרצים יוקפאו · חובה לבחור מתי" : "הפנייה תעבור ל״לחזור אליהם״ · חובה לבחור מתי"
      : "";
  const chooseOutcome = setOutcome;

  // mode: undefined (ניסיון ראשון) · "replace" (אישור החלפת המעקב) · "keep" (שמירה בלי מעקב חדש).
  const submit = async (mode) => {
    setError("");
    const text = summary.trim();
    if (!text) return setError("יש לכתוב את העדכון");
    if (!outcome) return setError("יש לבחור מה המצב עכשיו");
    if (closes && !reason) return setError("יש לבחור למה הפנייה נסגרת");
    const when = followupDate(followup);
    const sendFollowup = !!when && mode !== "keep";
    // מעקב לא נקבע לתאריך שכבר עבר.
    if (sendFollowup && pastDateError(when.date)) return setError("אי אפשר לקבוע מעקב לתאריך שכבר עבר");
    if (sendFollowup && activeFollowup && mode !== "replace" && !comeBack) return setConflict(activeFollowup);
    setBusy(true);
    try {
      const res = await log({ data: {
        id: opportunityId, activity_type: "phone", outcome, summary: text,
        followup: sendFollowup ? { ...when, action: text.slice(0, 300) } : undefined,
        replaceFollowup: mode === "replace",
        ...(closes ? { loss_reason: reason } : {}),
      } });
      if (!res) return setError("השמירה לא הגיעה לשרת. נסו שוב בעוד רגע");
      if (res.conflict) return setConflict(res.conflict);
      if (res.saved || res.ok) await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "השמירה נכשלה");
      // סגירה או דחייה מוציאות את הפנייה מהלוח — מרעננים אותו.
      if (CLOSING_OUTCOMES.includes(outcome)) await reload();
      toast.success("העדכון נשמר");
      close();
    } catch (e) {
      setError(actionErrorText(e, "השמירה נכשלה"));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={openComposer}
        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-start text-[13.5px] text-muted-foreground transition-colors hover:border-primary/40"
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
        {conflict ? (
          <FollowupReplaceConfirm current={conflict} busy={busy} onReplace={() => submit("replace")} onKeep={() => submit("keep")} onBack={() => setConflict(null)} />
        ) : (
          <div className="space-y-2">
            {/* שורה אחת: מצב · פעמון עגול. מתחת — ביטול ושמירה בצד שמאל. */}
            <div className="flex flex-wrap items-center gap-1.5">
              <OutcomeChips options={outcomes} value={outcome} onChange={chooseOutcome} />
              <ReminderButton value={followup} onChange={setFollowup} compact />
            </div>
            {closes && <CancelReasonSelect value={reason} onChange={setReason} />}
            <div className="flex items-center justify-end gap-1.5">
            <button type="button" disabled={busy} onClick={close} className="btn-ghost !h-8 !px-3 !text-[13px]">ביטול</button>
            <button type="button" disabled={busy} onClick={() => submit()} className="btn-primary !h-8 !px-4 !text-[13px]">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} שמירה
            </button>
            </div>
          </div>
        )}
        {/* מה יקרה בשמירה — רק כשהמצב משנה משהו מעבר לתיעוד. */}
        {hint && !conflict && <p className="text-[11.5px] leading-snug text-muted-foreground">{hint}</p>}
        {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    </div>
  );
}