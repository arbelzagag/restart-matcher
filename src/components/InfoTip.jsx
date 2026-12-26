import { useState } from "react";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// אייקון ״i״ עם הסבר קצר (tooltip). במחשב — נפתח במעבר עכבר או בפוקוס מהמקלדת; בטלפון — בהקשה.
// רכיב ה-tooltip (Radix) לא נפתח בהקשה במסך מגע, ואף נסגר בלחיצה על הכפתור עצמו — לכן הפתיחה כאן נשלטת:
// הקשה / לחיצה פותחת (preventDefault מדלג על הסגירה המובנית של Radix בלחיצה), ונסגר ביציאת העכבר,
// בהקשה מחוץ להסבר, ביציאה מהכפתור במקלדת או ב-Esc (ההתנהגות הרגילה של Radix).
// label — שם נגיש לכפתור (למשל ״הסבר: …״). children — תוכן ההסבר.
export default function InfoTip({ label, children, side = "bottom", className }) {
  const [open, setOpen] = useState(false);
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            onPointerDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.preventDefault();
              setOpen(true);
            }}
            className={cn(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              className
            )}
          >
            <Info className="h-4 w-4" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        {/* collisionPadding — מרווח מקצה המסך, כדי שבטלפון ההסבר לא ייצמד לשוליים. */}
        <TooltipContent side={side} dir="rtl" collisionPadding={8} className="max-w-[300px] text-right text-[12.5px] leading-relaxed">
          {children}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
