import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, Loader2, Search, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminSwapInfo, adminSwapLecturer } from "@/lib/swap-lecturer-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";
import LecturerThumb from "./LecturerThumb";

// החלפת מרצה — כפתור אחד. ניר בוחר: (1) כבר סגר עם מרצה אחר — ההרצאה עוברת אליו באותו שלב,
// או (2) לבטל ולחזור להתאמה ושיבוץ (החלון הקיים). הודעות למרצים — לפי סימון של ניר.
export default function SwapLecturerDialog({ open, onClose, opportunityId, currentId, currentName, past, canRelease, onRelease }) {
  const [q, setQ] = useState("");
  const [pick, setPick] = useState("");
  const [info, setInfo] = useState(null);
  const [notify, setNotify] = useState(!past);
  const [keepFee, setKeepFee] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const getInfo = useServerFn(adminSwapInfo);
  const swap = useServerFn(adminSwapLecturer);
  const { lecturers, reload } = useOpportunityStore();
  const qc = useQueryClient();

  useEffect(() => {
    if (open) { setQ(""); setPick(""); setInfo(null); setError(""); setNotify(!past); setKeepFee(true); }
  }, [open, past]);

  const options = useMemo(() => lecturers.filter((l) => l.id !== currentId && l.stageKey !== "inactive"), [lecturers, currentId]);
  const term = q.trim();
  const chosen = options.find((l) => l.id === pick);
  const shown = term && !chosen ? options.filter((l) => String(l.name || "").includes(term)).slice(0, 6) : [];

  const choose = async (l) => {
    setPick(l.id); setQ(l.name); setInfo(null); setError("");
    const res = await getInfo({ data: { id: opportunityId, lecturerId: l.id } }).catch(() => null);
    if (res?.ok) setInfo(res);
  };

  const save = async () => {
    if (!pick) return setError("יש לבחור את המרצה החדש");
    setBusy(true); setError("");
    try {
      const res = await swap({ data: { id: opportunityId, lecturerId: pick, notify, keepFee } });
      if (!res.ok) return setError(Object.values(res.errors || {})[0] || "ההחלפה נכשלה");
      await Promise.all([reload(), qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] })]);
      toast.success("המרצה הוחלף", { description: res.warnings?.[0] });
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && !v && onClose()}>
      <DialogContent dir="rtl" className="max-w-[460px] gap-3 [&>button:last-child]:left-4 [&>button:last-child]:right-auto">
        <DialogHeader className="pe-8 text-right sm:text-right">
          <DialogTitle className="text-[18px] font-bold">החלפת מרצה</DialogTitle>
        </DialogHeader>
        <p className="text-[13.5px] text-muted-foreground">מרצה משובץ: <span className="font-semibold text-foreground">{currentName || "מרצה"}</span></p>

        <p className="text-[14px] font-bold">כבר סגרתי עם מרצה אחר</p>
        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPick(""); setInfo(null); }} placeholder="חיפוש מרצה לפי שם" aria-label="חיפוש מרצה" className="h-10 w-full rounded-lg border border-border bg-card ps-8 pe-2.5 text-[14px]" />
        </div>
        {term && !chosen && (
          <ul className="max-h-48 overflow-auto rounded-lg border border-border">
            {shown.length ? shown.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => choose(l)} className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-[14px] hover:bg-accent">
                  <LecturerThumb lecturer={l} size="sm" /> {l.name}
                </button>
              </li>
            )) : <li className="px-2.5 py-2 text-[13px] text-muted-foreground">לא נמצא מרצה בשם הזה</li>}
          </ul>
        )}
        {chosen && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-signal-ok"><Check className="h-4 w-4" aria-hidden="true" /> {chosen.name}</p>
            {info?.clash && (
              <p className="flex items-start gap-1.5 rounded-lg bg-signal-wait-soft px-3 py-2 text-[13px] font-semibold text-signal-wait"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> למרצה הזה כבר יש הרצאה אחרת ב-{info.clash}</p>
            )}
            {info?.paid && (
              <p className="flex items-start gap-1.5 rounded-lg bg-signal-wait-soft px-3 py-2 text-[13px] font-semibold text-signal-wait"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> התשלום ל{currentName || "מרצה הקודם"} כבר סומן כשולם</p>
            )}
            {info?.fee != null && (
              <label className="flex items-center gap-2 text-[13.5px]">
                <input type="checkbox" checked={keepFee} onChange={(e) => setKeepFee(e.target.checked)} /> להשאיר את אותו שכר למרצה (₪{info.fee})
              </label>
            )}
            <label className="flex items-center gap-2 text-[13.5px]">
              <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> לשלוח הודעה לשני המרצים
            </label>
          </div>
        )}
        {error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>}
        <button type="button" onClick={save} disabled={busy || !pick} className="btn-primary w-full">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} החלפה
        </button>

        {canRelease && (
          <>
            <div className="border-t border-border" />
            <button type="button" onClick={() => { onClose(); onRelease(); }} disabled={busy} className="btn-ghost w-full">
              <Undo2 className="h-4 w-4" aria-hidden="true" /> לבטל ולחזור להתאמה ושיבוץ
            </button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
