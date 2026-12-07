import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// הסבר הניקוד הקיים — 70% התאמת ערכים ו־30% הוגנות. אין כאן חישוב, רק את הנוסחה.
export default function MatchExplainer() {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border/70 bg-muted/25">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-1.5 px-3 py-2 text-[12.5px] font-bold text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform duration-200", !open && "-rotate-90")} />
        איך מחושבת ההתאמה?
      </button>
      {open && (
        <dl className="space-y-1.5 border-t border-border/60 px-3 py-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
          <div className="flex gap-2.5">
            <dt className="w-9 shrink-0 font-bold text-foreground">70%</dt>
            <dd>התאמת ערכים — חלק הערכים שבחר הלקוח שהמרצה מלמד.</dd>
          </div>
          <div className="flex gap-2.5">
            <dt className="w-9 shrink-0 font-bold text-foreground">30%</dt>
            <dd>הוגנות — פחות הרצאות שהתקיימו ב־12 החודשים האחרונים.</dd>
          </div>
          <p className="pt-0.5">מרצה שהלקוח ביקש נכנס למועמדים לפנייה לפני כולם, בנפרד מהניקוד.</p>
        </dl>
      )}
    </div>
  );
}