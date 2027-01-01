import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { ERROR_FIX } from "@/lib/answer-reasons";
import ReasonChips from "./ReasonChips";
import useReasonLists from "./useReasonLists";

const slot = (s) => [s.date ? s.date.split("-").reverse().join("/") : "", s.time].filter(Boolean).join(" · ") || "ללא מועד";

// לפני שמירת מועד חדש במקום מועד שכבר נקבע: מי ביקש לשנות? חובה — בלי בחירה אין שמירה.
export default function DateReasonDialog({ ask }) {
  const { dateChange } = useReasonLists();
  const [reason, setReason] = useState("");
  const close = (r) => { setReason(""); ask?.answer(r); };
  return (
    <Dialog open={!!ask} onOpenChange={(o) => !o && close(null)}>
      <DialogContent dir="rtl" className="max-w-[440px] text-right">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>מי ביקש לשנות את המועד?</DialogTitle>
          <DialogDescription>
            {ask ? `${slot(ask.from)} ← ${slot(ask.to)}` : ""}
          </DialogDescription>
        </DialogHeader>
        <ReasonChips reasons={dateChange} value={reason} onChange={setReason} />
        {reason === ERROR_FIX && <p className="text-[13px] text-muted-foreground">תיקון טעות לא נספר בדוחות כשינוי מועד.</p>}
        <DialogFooter className="gap-2 sm:justify-start">
          <button type="button" disabled={!reason} onClick={() => close(reason)} className="h-10 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground disabled:opacity-40">שמירת המועד</button>
          <button type="button" onClick={() => close(null)} className="h-10 rounded-lg border border-border px-5 text-[15px] font-semibold">ביטול</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
