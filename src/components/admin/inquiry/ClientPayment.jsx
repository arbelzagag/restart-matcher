import { useState } from "react";
import { CheckCircle2, Pencil } from "lucide-react";

const dmy = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const shekel = (n) => `₪${Number(n).toLocaleString("he-IL")}`;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());

// תשלום הלקוח אחרי ההרצאה: ״ממתין לתשלום״ עם כפתור אחד, או ״התשלום התקבל״ עם תאריך, סכום והערה.
// ללא חיוב או בהתנדבות — שורה שקטה בלי כפתור. onPayment(payload) → { ok, errors }.
export default function ClientPayment({ opportunity: o, onPayment, busy }) {
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const paid = o.paymentKey === "paid";
  const saving = busy === "payment";

  if (o.isVolunteer || o.noClientCharge) return <p className="text-[14.5px] text-muted-foreground">{o.isVolunteer ? "הרצאה בהתנדבות" : "ללא חיוב ללקוח"}</p>;

  const open = () => {
    setErrors({});
    setDraft({ date: o.paymentDate || today(), amount: String(o.paymentAmount ?? o.fee ?? ""), note: o.paymentNote || "" });
  };
  const put = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  const finish = (res) => (res?.ok ? setDraft(null) : setErrors(res?.errors || {}));
  const save = async (e) => {
    e.preventDefault();
    finish(await onPayment({ received: true, date: draft.date, amount: Number(draft.amount), note: draft.note }));
  };

  if (draft) {
    const ready = draft.date && Number(draft.amount) > 0;
    const error = Object.values(errors)[0];
    const row = "flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5";
    return (
      <form onSubmit={save} aria-label="פרטי התשלום" className="space-y-3">
        <div className={row}>
          <label htmlFor="pay-date" className="text-[14px] font-semibold">תאריך התשלום</label>
          <input id="pay-date" type="date" max={today()} value={draft.date} onChange={put("date")} className="held-input w-44" />
        </div>
        <div className={row}>
          <label htmlFor="pay-amount" className="text-[14px] font-semibold">סכום בשקלים</label>
          <input id="pay-amount" type="number" min={0} step="any" inputMode="decimal" value={draft.amount} onChange={put("amount")} className="held-input w-44" />
        </div>
        <div className={row}>
          <label htmlFor="pay-note" className="text-[14px] font-semibold">הערה</label>
          <input id="pay-note" value={draft.note} onChange={put("note")} maxLength={500} placeholder="לא חובה" className="held-input w-full sm:w-64" />
        </div>
        {error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={!ready || saving} className="btn-primary h-10 px-5 text-[14px]">{saving ? "שומר…" : "שמירה"}</button>
          <button type="button" onClick={() => setDraft(null)} disabled={saving} className="btn-ghost h-10 px-4 text-[14px]">ביטול</button>
          {paid && (
            <button type="button" disabled={saving} onClick={async () => finish(await onPayment({ received: false }))} className="ms-auto text-[13px] font-semibold text-muted-foreground hover:text-primary hover:underline">
              התשלום לא התקבל, ביטול הסימון
            </button>
          )}
        </div>
      </form>
    );
  }
  if (paid) {
    const line = [o.paymentAmount != null && shekel(o.paymentAmount), dmy(o.paymentDate)].filter(Boolean).join(" · ");
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[16px] font-bold text-signal-ok"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> התשלום התקבל</p>
          {line && <p className="ps-[22px] text-[14px] tabular-nums text-muted-foreground">{line}</p>}
          {o.paymentNote && <p className="break-words ps-[22px] text-[14px] text-muted-foreground">{o.paymentNote}</p>}
        </div>
        <button type="button" onClick={open} aria-label="עריכת התשלום" title="עריכת התשלום" className="contact-icon"><Pencil className="h-4 w-4" /></button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p className="flex flex-wrap items-center gap-2.5">
        <span className="text-[17px] font-bold tabular-nums">{o.fee ? shekel(o.fee) : "המחיר לא צוין"}</span>
        <span className="rounded-full bg-[#fdf0d8] px-2.5 py-0.5 text-[13px] font-bold text-[#7a4c0a]">{o.paymentKey === "invoiced" ? "נשלחה חשבונית" : "ממתין לתשלום"}</span>
      </p>
      <button type="button" onClick={open} className="btn-primary h-10 px-5 text-[14px]">התשלום התקבל</button>
    </div>
  );
}
