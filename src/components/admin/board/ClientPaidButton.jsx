import { useState } from "react";
import { CircleCheck, Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { amountText } from "@/lib/client-paid";
import { useClientPaid } from "@/components/admin/useClientPaid";
import { stopProps } from "./BoardPopover";

// הרצאה שהתקיימה: ״הלקוח שילם״ (או ״סיום טיפול״ כשאין חיוב), עם חלון אישור לפני שהפנייה יוצאת מהלוח.
export default function ClientPaidButton({ o, className }) {
  const { close } = useClientPaid();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const free = o.isVolunteer || o.noClientCharge;
  const label = free ? "סיום טיפול" : "הלקוח שילם";
  const confirm = async () => {
    setBusy(true);
    const res = await close(o.id, { free });
    setBusy(false);
    if (res.ok) setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <CircleCheck className="me-1.5 h-4 w-4" aria-hidden="true" />
        {label}
      </button>
      <AlertDialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <AlertDialogContent dir="rtl" className="w-[calc(100%-1.5rem)] rounded-2xl sm:max-w-[440px]" {...stopProps}>
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>{free ? "לסיים את הטיפול בפנייה?" : "לסמן שהלקוח שילם?"}</AlertDialogTitle>
            <AlertDialogDescription>הפנייה תסומן כהושלמה ותצא מהלוח. אפשר להחזיר אותה בכל זמן מרשימת ״הושלמו״.</AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-xl border border-board-line bg-board-page px-4 py-3 text-[14px]">
            <dt className="text-board-muted">לקוח</dt>
            <dd className="truncate font-semibold text-board-ink">{o.org || o.contact || "לא צוין"}</dd>
            <dt className="text-board-muted">סכום</dt>
            <dd className="font-semibold text-board-ink">{free ? "ללא חיוב" : amountText(o.fee) || "לא צוין מחיר"}</dd>
          </dl>
          <AlertDialogFooter className="gap-2 sm:justify-start sm:space-x-0">
            <button type="button" disabled={busy} onClick={confirm} className="btn-primary h-10 text-[14px]">
              {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {busy ? "שומר…" : free ? "כן, לסיים" : "כן, הלקוח שילם"}
            </button>
            <AlertDialogCancel disabled={busy} className="mt-0">חזרה</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
