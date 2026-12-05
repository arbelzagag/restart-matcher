import { useState } from "react";
import { ChevronDown } from "lucide-react";

// כל תשובות הטופס הציבורי כפי שנשלחו — מקופל כברירת מחדל כדי לחסוך גלילה.
export default function ClientRequestsBlock({ formAnswers = [] }) {
  const [open, setOpen] = useState(false);
  if (!formAnswers.length) return null;
  return (
    <section className="rounded-2xl bg-muted/50">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between px-5 py-4 text-right">
        <span className="text-[14px] font-bold text-foreground">כל התשובות מהטופס <span className="font-semibold text-muted-foreground">({formAnswers.length})</span></span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <dl className="divide-y divide-border/60 px-5 pb-4">
          {formAnswers.map((a, i) => (
            <div key={i} className="grid gap-1 py-2.5 sm:grid-cols-[14rem_1fr] sm:gap-4">
              <dt className="text-[13px] text-muted-foreground">{a.question}</dt>
              <dd className="whitespace-pre-wrap text-[14px] font-medium text-foreground">{a.answer}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}