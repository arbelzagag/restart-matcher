import { AnswerText } from "./FormAnswersPanel";
import { useState } from "react";
import { FileText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// הטופס המקורי — התשובות כפי שהתקבלו מהלקוח בעת הפנייה (נשמרות בנפרד ואינן נדרסות בעריכת ההזמנה).
// קישור משני וקומפקטי; התוכן לקריאה בלבד.
export default function OriginalFormLink({ answers = [] }) {
  const [open, setOpen] = useState(false);
  if (!answers.length) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
      >
        <FileText className="h-3.5 w-3.5" aria-hidden="true" /> הטופס המקורי
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-w-2xl text-right">
          <DialogHeader className="pr-6 text-right">
            <DialogTitle>הטופס המקורי</DialogTitle>
            <DialogDescription>התשובות כפי שהתקבלו מהלקוח בטופס האתר</DialogDescription>
          </DialogHeader>
          <dl className="max-h-[60vh] divide-y divide-border/60 overflow-y-auto">
            {answers.map((a, i) => (
              <div key={i} className="grid gap-1 py-2.5 sm:grid-cols-[12rem_1fr] sm:gap-4">
                <dt className="text-[13px] text-muted-foreground">{a.question}</dt>
                <dd className="whitespace-pre-wrap text-[14px] font-medium text-foreground"><AnswerText text={a.answer} /></dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}