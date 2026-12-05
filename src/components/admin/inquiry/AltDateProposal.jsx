import { useState } from "react";
import { CalendarClock, Check, Loader2 } from "lucide-react";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// המועד החלופי שהמרצה הציע — מוצג בגלוי, עם אישור המועד או הצעת מועד נגדי.
export default function AltDateProposal({ invite, busy, onAnswer }) {
  const [counter, setCounter] = useState(false);
  const [date, setDate] = useState(invite.altDate || "");
  const [time, setTime] = useState(invite.altTime || "");
  const [doing, setDoing] = useState(null);
  const act = async (decision) => {
    setDoing(decision);
    const ok = await onAnswer(decision, decision === "counter" ? date : undefined, decision === "counter" ? time : undefined);
    setDoing(null);
    if (ok) setCounter(false);
  };

  return (
    <div className="w-full border-t border-border/70 px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
          <CalendarClock className="h-4 w-4 text-chart-4" />
          הציע/ה מועד: {fmt(invite.altDate)}{invite.altTime && ` · ${invite.altTime}`}
        </span>
        <div className="ms-auto flex items-center gap-1.5">
          <button type="button" disabled={busy} onClick={() => act("accept")} className="btn-primary h-8 px-3 text-[13px]">
            {doing === "accept" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} אישור המועד
          </button>
          <button type="button" disabled={busy} onClick={() => setCounter((v) => !v)} className="btn-ghost h-8 px-3 text-[13px]">מועד נגדי</button>
        </div>
      </div>
      {invite.note && <p className="mt-1.5 text-[12px] text-muted-foreground">״{invite.note}״</p>}
      {counter && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[14px]" />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[14px]" />
          <button type="button" disabled={busy || !date || !time} onClick={() => act("counter")} className="btn-secondary h-9 px-3 text-[13px]">
            {doing === "counter" && <Loader2 className="h-3.5 w-3.5 animate-spin" />} שליחה למרצה
          </button>
        </div>
      )}
    </div>
  );
}