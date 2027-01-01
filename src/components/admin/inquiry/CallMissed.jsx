import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, PhoneMissed } from "lucide-react";
import { toast } from "sonner";
import { adminLogActivity, listInquiryActivities } from "@/lib/activity-fns";
import { currentStateOf, fmtNaive } from "@/lib/customer-activity";
import { nowIL } from "@/lib/il-time";
import { useOpportunityStore } from "@/lib/opportunityStore";
import FollowupReplaceConfirm from "./FollowupReplaceConfirm";
import { inDays } from "./ReminderButton";
import { actionErrorText } from "@/lib/action-error";

// ההצעה לניסיון הבא: מחר ב־10:00. הטקסט נשמר בהיסטוריית הטיפול ובתזכורת.
const MODES = {
  no_answer: { title: "מתי לנסות שוב?", summary: "ניסיון התקשרות", action: "לנסות שוב להתקשר ללקוח", date: () => inDays(1), time: "10:00", done: "נרשם, ונקבעה תזכורת לניסיון הבא" },
  come_back_later: { title: "מתי לחזור ללקוח?", summary: "לחזור ללקוח", action: "לחזור ללקוח", date: () => "", time: "10:00", done: "הפנייה עברה ל״לחזור אליהם״" },
};
const weekday = (ymd) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString("he-IL", { weekday: "long", timeZone: "UTC" });

// השיחה לא התקיימה: שני קיצורי דרך לאותו תיעוד שבניהול הטיפול (כל חמשת המצבים נשארים שם). שום הודעה לא נשלחת ללקוח.
export default function CallMissed({ opportunityId }) {
  const [mode, setMode] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [conflict, setConflict] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useServerFn(adminLogActivity);
  const listFn = useServerFn(listInquiryActivities);
  const qc = useQueryClient();
  const { reload } = useOpportunityStore();
  const { data } = useQuery({ queryKey: ["inquiry-activities", opportunityId], queryFn: () => listFn({ data: { id: opportunityId } }) });
  const waiting = currentStateOf(data?.activities || [])?.outcome === "no_answer" ? data?.followup : null;

  const start = (key) => { setMode(key); setDate(MODES[key].date()); setTime(MODES[key].time); setConflict(null); setError(""); };
  const close = () => { setMode(null); setConflict(null); setError(""); };

  // how: undefined (ניסיון ראשון) · "replace" (החלפת תזכורת קיימת) · "keep" (רק תיעוד, התזכורת הקיימת נשארת).
  const submit = async (how) => {
    if (!date || !time) return setError("יש לבחור תאריך ושעה");
    if (`${date}T${time}` <= nowIL().slice(0, 16)) return setError("המועד כבר עבר. יש לבחור מועד מאוחר יותר");
    setError("");
    setBusy(true);
    const m = MODES[mode];
    const send = (replace) => log({ data: {
      id: opportunityId, activity_type: "phone", outcome: mode, summary: m.summary,
      followup: how === "keep" ? undefined : { date, time, action: m.action },
      replaceFollowup: replace,
    } });
    try {
      let res = await send(how === "replace");
      // תזכורת שמועדה עבר כבר מולאה בניסיון הזה — מוחלפת בלי לשאול. תזכורת עתידית — רק באישור.
      if (res?.conflict && res.conflict.at.slice(0, 16) <= nowIL().slice(0, 16)) res = await send(true);
      if (!res) return setError("השמירה לא הגיעה לשרת. נסו שוב בעוד רגע");
      if (res.conflict) return setConflict(res.conflict);
      if (res.saved || res.ok) await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "השמירה נכשלה");
      await reload();
      toast.success(how === "keep" ? "נרשם. התזכורת הקיימת נשארה" : m.done);
      close();
    } catch (e) {
      setError(actionErrorText(e, "השמירה נכשלה"));
    } finally {
      setBusy(false);
    }
  };

  if (!mode) {
    return (
      <div className="space-y-2.5 border-t border-border/70 pt-3.5">
        {waiting && (
          <p role="status" className="flex items-start gap-2 text-[14px]">
            <PhoneMissed className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span><b className="font-semibold">אין מענה</b> · תזכורת: <span dir="ltr" className="tabular-nums">{fmtNaive(waiting.at)}</span></span>
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="text-[14px] text-muted-foreground">השיחה לא התקיימה?</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => start("no_answer")} className="btn-ghost h-9 px-3.5 text-[13.5px]">אין מענה</button>
            <button type="button" onClick={() => start("come_back_later")} className="btn-ghost h-9 px-3.5 text-[13.5px]">לחזור מאוחר יותר</button>
          </div>
        </div>
      </div>
    );
  }

  const later = mode === "come_back_later";
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} aria-labelledby="missed-title" className="space-y-3 border-t border-border/70 pt-3.5">
      <h3 id="missed-title" className="text-[15px] font-bold">{MODES[mode].title}</h3>
      {conflict ? (
        <FollowupReplaceConfirm current={conflict} busy={busy} onReplace={() => submit("replace")} onKeep={() => submit("keep")} onBack={() => setConflict(null)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" autoFocus aria-label="תאריך" min={inDays(0)} value={date} onChange={(e) => { setDate(e.target.value); setError(""); }} className="held-input min-w-0 flex-1 basis-[150px] text-right" />
            <input type="time" aria-label="שעה" value={time} onChange={(e) => { setTime(e.target.value); setError(""); }} className="held-input w-[110px]" />
          </div>
          <p className="text-[13px] text-muted-foreground">
            {later ? "הפנייה תצא מהלוח לרשימת «לחזור אליהם», ותהיה תזכורת במועד הזה." : <>{date && `${weekday(date)}. `}תהיה תזכורת במועד הזה. ללקוח לא נשלחת הודעה.</>}
          </p>
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !date || !time} className="btn-primary h-10 flex-1 justify-center text-[14px]">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} שמירה
            </button>
            <button type="button" onClick={close} disabled={busy} className="btn-ghost h-10 px-4 text-[14px]">ביטול</button>
          </div>
        </>
      )}
      {error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>}
    </form>
  );
}
