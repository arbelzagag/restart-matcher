import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CalendarDays, X } from "lucide-react";
import { fmtDateTime } from "@/lib/treatment-history";

// כל תשובות הטופס הציבורי, בלוח צד משמאל. הפנייה נשארת גלויה מימין (רקע שקוף כמעט),
// סוגרים באיקס, ב־Esc או בלחיצה מחוץ ללוח. trigger — האלמנט שפותח (התגית ״טופס האתר״).
// תאריך מהטופס (YYYY-MM-DD) ← פורמט ישראלי DD/MM/YYYY, משמאל לימין.
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
export const AnswerText = ({ text }) => {
  const m = ISO_DAY.exec(String(text || "").trim());
  return m ? <span dir="ltr" className="tabular-nums">{`${m[3]}/${m[2]}/${m[1]}`}</span> : (text || "—");
};

export default function FormAnswersPanel({ answers = [], submittedAt, trigger }) {
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          dir="rtl"
          className="fixed inset-y-0 left-0 z-50 flex w-full max-w-[420px] flex-col border-r border-border bg-card shadow-xl duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <DialogPrimitive.Title className="text-[16px] font-bold text-foreground">
                תשובות מהטופס <span className="font-semibold text-muted-foreground">· {answers.length}</span>
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">כפי שהלקוח מילא בטופס האתר</DialogPrimitive.Description>
              {submittedAt && (
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-medium text-muted-foreground">
                  <CalendarDays className="h-3 w-3" /> מולא ב־<span dir="ltr" className="tabular-nums">{fmtDateTime(submittedAt)}</span>
                </span>
              )}
            </div>
            <DialogPrimitive.Close className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="סגירה">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          <dl className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
            {answers.map((a, i) => (
              <div key={i} className="rounded-xl bg-muted/45 px-3.5 py-2.5">
                <dt className="text-[12px] text-muted-foreground">{a.question}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-[14px] font-medium text-foreground"><AnswerText text={a.answer} /></dd>
              </div>
            ))}
          </dl>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
