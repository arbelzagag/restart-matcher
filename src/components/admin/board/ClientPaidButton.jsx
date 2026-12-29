import { useState } from "react";
import { CircleCheck, Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { amountText } from "@/lib/client-paid";
import { useClientPaid } from "@/components/admin/useClientPaid";
import { stopProps } from "./BoardPopover";

// כפתורים עדינים, בסגנון כפתורי המשוב. מוגדרים כאן כדי לא לשנות כפתורים וחלונות במסכים אחרים.
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60";
export const CARD_BUTTON = `inline-flex h-8 items-center gap-1.5 rounded-full border border-board-line bg-card px-3 text-[12.5px] font-semibold text-board-ink transition-colors hover:border-primary/40 hover:bg-accent/60 ${FOCUS}`; // גם לכפתורי המשוב בכרטיס
const DIALOG_BUTTON = `inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${FOCUS}`;

// מצב כטקסט שקט עם נקודת צבע — כדי שלא ייראה כמו כפתור.
export function State({ dot, children }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12.5px] text-board-muted">
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

// התשלום פתוח: המצב ולצדו הכפתור — אותו רכיב בכרטיס בלוח ובתוך תיק הפנייה.
export function OpenPayment({ o }) {
  const free = o.isVolunteer || o.noClientCharge;
  return (
    <div className="flex items-center gap-2.5">
      <State dot={free ? "bg-board-muted/40" : "bg-amber-400"}>{free ? "ללא חיוב" : "טרם שולם"}</State>
      <ClientPaidButton o={o} />
    </div>
  );
}

// הרצאה שהתקיימה: ״הלקוח שילם״ (או ״סיום טיפול״ כשאין חיוב), עם חלון אישור לפני שהפנייה יוצאת מהלוח.
// className — עיצוב אחר לכפתור, בשורה הקומפקטית בלוח.
export function ClientPaidButton({ o, className = CARD_BUTTON }) {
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
      <button type="button" onClick={() => setOpen(true)} title={free ? "ללא חיוב" : "טרם שולם"} className={className}>
        <CircleCheck className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
        {label}
      </button>
      <AlertDialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <AlertDialogContent dir="rtl" className="w-[calc(100%-2rem)] max-w-[360px] gap-0 rounded-2xl border-board-line bg-card p-5 sm:rounded-2xl" {...stopProps}>
          <AlertDialogHeader className="space-y-1 text-right sm:text-right">
            <AlertDialogTitle className="text-[16px] font-semibold leading-snug text-board-ink">{free ? "לסיים את הטיפול בפנייה?" : "לסמן שהלקוח שילם?"}</AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] leading-relaxed text-board-muted">
              הפנייה תצא מהלוח ותעבור ל״הושלמו״. משם אפשר להחזיר אותה בכל זמן.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="mt-3.5 flex items-baseline justify-between gap-4 border-t border-board-line/70 pt-3 text-[13.5px]">
            <span className="min-w-0 truncate text-board-ink"><span className="sr-only">לקוח: </span>{o.org || o.contact || "לא צוין"}</span>
            <span className="shrink-0 tabular-nums text-board-ink"><span className="sr-only">סכום: </span>{free ? "ללא חיוב" : amountText(o.fee) || "לא צוין מחיר"}</span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button type="button" disabled={busy} onClick={confirm} className={`${DIALOG_BUTTON} bg-primary text-primary-foreground hover:bg-primary/90`}>
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {busy ? "שומר…" : free ? "כן, לסיים" : "כן, הלקוח שילם"}
            </button>
            <AlertDialogCancel disabled={busy} className={`${DIALOG_BUTTON} mt-0 border-0 bg-transparent text-board-muted shadow-none hover:bg-secondary hover:text-board-ink`}>חזרה</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}