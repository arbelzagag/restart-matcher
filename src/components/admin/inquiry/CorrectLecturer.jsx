import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminCorrectLecturer } from "@/lib/correct-lecturer-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";

// תיקון מרצה בהרצאה שעברה: מי באמת העביר אותה. רישום בלבד — בלי הודעות ובלי שינוי שלב.
export default function CorrectLecturer({ opportunityId, currentId, currentName }) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fix = useServerFn(adminCorrectLecturer);
  const { lecturers, reload } = useOpportunityStore();
  const qc = useQueryClient();
  const options = useMemo(
    () => lecturers.filter((l) => l.id !== currentId && l.stageKey !== "inactive").sort((a, b) => String(a.name).localeCompare(String(b.name), "he")),
    [lecturers, currentId],
  );
  const chosen = options.find((l) => l.id === pick);

  const save = async () => {
    if (!pick) return setError("יש לבחור את המרצה שהעביר את ההרצאה");
    setBusy(true);
    setError("");
    try {
      const res = await fix({ data: { id: opportunityId, lecturerId: pick, note: note.trim() || undefined } });
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "התיקון נכשל");
      await Promise.all([reload(), qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] })]);
      toast.success("המרצה תוקן", { description: res.warnings?.[0] });
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setPick(""); setNote(""); setError(""); }} className="btn-ghost h-[38px] px-3 text-[13px]">
        <UserCog className="h-4 w-4" aria-hidden="true" /> תיקון מרצה
      </button>
      <Dialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <DialogContent dir="rtl" className="max-w-[440px] gap-3 [&>button:last-child]:left-4 [&>button:last-child]:right-auto">
          <DialogHeader className="pe-8 text-right sm:text-right">
            <DialogTitle className="text-[18px] font-bold">מי העביר את ההרצאה?</DialogTitle>
          </DialogHeader>
          <p className="text-[13.5px] text-muted-foreground">רשום היום: <span className="font-semibold text-foreground">{currentName || "מרצה"}</span></p>
          <select value={pick} onChange={(e) => setPick(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-card px-2.5 text-[14px]">
            <option value="">בחירת המרצה</option>
            {options.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="הערה (לא חובה)" className="h-10 w-full rounded-lg border border-border bg-card px-2.5 text-[14px]" />
          {chosen && <p className="text-[13px] text-muted-foreground">ההרצאה תירשם על שם {chosen.name}. לא תישלח הודעה לאף אחד.</p>}
          {error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={save} disabled={busy} className="btn-primary flex-1">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} שמירת התיקון
            </button>
            <button type="button" onClick={() => setOpen(false)} disabled={busy} className="btn-ghost flex-1">ביטול</button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
