import { useState } from "react";
import { Pencil } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";

// משתתפים בפועל מתוך הצפויים. העיפרון פותח עריכה במקום; נשמר ב״שמירה״ או ב-Enter.
export default function LectureSummaryRow({ opportunity: o, expected }) {
  const { updateOpportunity } = useOpportunityStore();
  const [value, setValue] = useState(null);
  const [busy, setBusy] = useState(false);
  const editing = value !== null;
  // הרצאה שהתקיימה תמיד עם מספר משתתפים.
  const valid = /^\d+$/.test(String(value ?? "").trim());
  const want = String(expected ?? "").trim();
  const save = async (e) => {
    e.preventDefault();
    if (!valid) return;
    const next = Number(value);
    if (next !== (o.actualAttendees ?? null)) {
      setBusy(true);
      const res = await updateOpportunity(o.id, { actualAttendees: next }).catch(() => ({ ok: false }));
      setBusy(false);
      if (res?.ok === false) return;
    }
    setValue(null);
  };
  if (editing) {
    return (
      <form onSubmit={save} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <label htmlFor="held-attendees" className="text-[14px] font-semibold text-foreground">כמה השתתפו בפועל</label>
        <span className="flex items-center gap-2">
          <input id="held-attendees" autoFocus type="number" min={0} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} className="held-input w-24" />
          <button type="submit" disabled={!valid || busy} className="btn-primary h-10 px-4 text-[14px]">{busy ? "שומר…" : "שמירה"}</button>
          <button type="button" onClick={() => setValue(null)} disabled={busy} className="btn-ghost h-10 px-3 text-[14px]">ביטול</button>
        </span>
      </form>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[14.5px] text-muted-foreground">
        <span className="text-[17px] font-bold tabular-nums text-foreground">{o.actualAttendees == null ? "מספר המשתתפים לא צוין" : o.actualAttendees === 1 ? "משתתף אחד" : `${o.actualAttendees} משתתפים`}</span>
        {want && <> {/^\d+$/.test(want) ? `מתוך ${want} צפויים` : `צפי: ${want}`}</>}
      </p>
      <button type="button" onClick={() => setValue(String(o.actualAttendees ?? ""))} aria-label="עריכת מספר המשתתפים" title="עריכת מספר המשתתפים" className="contact-icon"><Pencil className="h-4 w-4" /></button>
    </div>
  );
}
