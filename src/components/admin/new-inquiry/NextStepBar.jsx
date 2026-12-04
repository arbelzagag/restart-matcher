import { ArrowLeft } from "lucide-react";

// אזור הצעד הבא — הסבר קצר ופעולה ראשית אחת, ופעולה משנית אופציונלית.
export default function NextStepBar({ title, hint, children }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-accent/60 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <ArrowLeft className="mt-1 h-4 w-4 shrink-0 text-accent-foreground" />
        <div>
          <div className="text-[12.5px] font-bold text-accent-foreground">הצעד הבא</div>
          <div className="text-[15px] font-semibold text-foreground">{title}</div>
          {hint && <div className="mt-0.5 text-[13px] text-muted-foreground">{hint}</div>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
    </div>
  );
}