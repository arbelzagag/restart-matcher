import { useState } from "react";
import { CalendarClock, Check, Loader2 } from "lucide-react";
import { slotError, pastDateError, todayIL, LECTURE_MIN_TIME, LECTURE_MAX_TIME } from "@/lib/schedule-rules";

const fmt = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// המועד החלופי שהמרצה הציע — מוצג בנפרד מהמועד המקורי, עם אישור המועד או הצעת מועד נגדי.
// התצוגה כאן אינה אישור של המועד המבוקש; שום מועד אינו מתעדכן אוטומטית.
// מועד חלופי למועד קיים: רק אחרי בדיקה מול הלקוח (ניר מסמן במפורש שהלקוח אישר). מועד פתוח: ״קביעת המועד לפנייה״ בלחיצה אחת, כמו אצל חן.
export default function AltDateProposal({ invite, original, busy, onAnswer }) {
  const open = !!invite.openDate;
  const [counter, setCounter] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [clientOk, setClientOk] = useState(false);
  const [date, setDate] = useState(invite.altDate || "");
  const [time, setTime] = useState(invite.altTime || "");
  const [doing, setDoing] = useState(null);
  // מועד נגדי: לא תאריך שעבר, ושעה בין 08:00 ל-23:00. מועד שהמרצה הציע ועבר — אי אפשר לאשר.
  const counterError = date && time ? slotError(date, time) : null;
  const altPast = pastDateError(invite.altDate);
  const act = async (decision) => {
    setDoing(decision);
    const ok = await onAnswer(decision, decision === "counter" ? date : undefined, decision === "counter" ? time : undefined, decision === "accept" ? clientOk : undefined);
    setDoing(null);
    if (ok) { setCounter(false); setConfirming(false); setClientOk(false); }
  };

  return (
    <div className="w-full border-t border-board-sales/20 bg-board-sales-soft/50 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {/* בבקשה עם מועד פתוח אין ״מועד מקורי״ — ההצעה של המרצה יכולה להפוך למועד הפנייה. */}
        {!open && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            המועד המקורי:
            <span className="font-semibold tabular-nums text-foreground">
              {original?.date ? fmt(original.date) : "—"}
              {original?.time && ` · ${original.time}`}
            </span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-board-sales">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
          {open ? "מועד שהמרצה הציע:" : "המועד שהמרצה הציע:"}
          <span className="font-bold tabular-nums">
            {fmt(invite.altDate)}
            {invite.altTime && ` · ${invite.altTime}`}
          </span>
        </span>
        <div className="ms-auto flex items-center gap-1.5">
          <button type="button" disabled={busy || !!altPast} title={altPast ? "המועד שהמרצה הציע כבר עבר" : undefined} onClick={() => { if (open) return act("accept"); setConfirming((v) => !v); setCounter(false); }} aria-expanded={open ? undefined : confirming} className="btn-primary h-8 px-3 text-[13px]">
            {doing === "accept" && open ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} {open ? "קביעת המועד לפנייה" : "אישור המועד"}
          </button>
          <button type="button" disabled={busy} onClick={() => { setCounter((v) => !v); setConfirming(false); }} className="btn-ghost h-8 px-3 text-[13px]">
            {open ? "מועד אחר" : "מועד נגדי"}
          </button>
        </div>
      </div>
      {altPast && <p className="mt-1.5 text-[12px] font-semibold text-destructive">המועד שהמרצה הציע כבר עבר. אפשר להציע למרצה מועד נגדי</p>}
      {invite.note && (
        <p className="mt-1.5 text-[12px] text-muted-foreground">{open ? "מועדים נוספים שהוצעו: " : ""}״{invite.note}״</p>
      )}
      {open && <p className="mt-1 text-[12px] text-muted-foreground">קביעת המועד מעדכנת את מועד הפנייה, והמרצה הזה נחשב זמין למועד</p>}
      {confirming && !open && (
        <div className="mt-2.5 rounded-lg border border-border bg-card p-3">
          <p className="text-[13px] font-semibold text-foreground">לפני שמאשרים: צריך לבדוק מול הלקוח שהמועד החדש מתאים לו</p>
          <label className="mt-2 flex cursor-pointer items-start gap-2 text-[13px] text-foreground">
            <input type="checkbox" checked={clientOk} onChange={(e) => setClientOk(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
            <span>
              וידאתי מול הלקוח שהמועד <bdi className="font-semibold tabular-nums">{fmt(invite.altDate)}{invite.altTime && ` · ${invite.altTime}`}</bdi> מתאים לו
            </span>
          </label>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button type="button" disabled={busy || !clientOk} onClick={() => act("accept")} className="btn-primary h-9 px-3 text-[13px]">
              {doing === "accept" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} הלקוח אישר, לעדכן את המועד
            </button>
            <span className="text-[12px] text-muted-foreground">הלקוח לא מסכים? אפשר להציע למרצה מועד נגדי.</span>
          </div>
        </div>
      )}
      {counter && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <input type="date" min={todayIL()} value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[14px]" />
          <input type="time" min={LECTURE_MIN_TIME} max={LECTURE_MAX_TIME} value={time} onChange={(e) => setTime(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[14px]" />
          <button type="button" disabled={busy || !date || !time || !!counterError} onClick={() => act("counter")} className="btn-secondary h-9 px-3 text-[13px]">
            {doing === "counter" && <Loader2 className="h-3.5 w-3.5 animate-spin" />} שליחה למרצה
          </button>
          {counterError && <span className="text-[12px] font-semibold text-destructive">{counterError}</span>}
        </div>
      )}
    </div>
  );
}