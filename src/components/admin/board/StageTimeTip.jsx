import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const DELAY = 1000;
// אזורים בשורה שיש להם חלונית או הסבר משלהם — עליהם המשך לא נפתח, כדי שלא יהיו שתי חלוניות יחד.
const OWN = "button, a, [title], [data-own-hover]";

// כמה זמן הפנייה בשלב הזה — שורה קטנה שנפתחת אחרי שנייה של עמידה על השורה (או מעבר אליה במקלדת).
// children — השורה עצמה, אלמנט אחד. בלי text אין חלונית.
export default function StageTimeTip({ text, children }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const wait = () => { timer.current ??= setTimeout(() => setOpen(true), DELAY); };
  const stop = () => { clearTimeout(timer.current); timer.current = null; setOpen(false); };
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!text) return children;

  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const own = e.target.closest(OWN);
    // חלונית שנפתחה מתוך השורה מצוירת מחוץ לה, אבל האירועים שלה מגיעים לכאן.
    if (e.buttons || !e.currentTarget.contains(e.target) || (own && own !== e.currentTarget && e.currentTarget.contains(own))) stop();
    else wait();
  };
  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={(next) => !next && stop()}>
        <TooltipTrigger
          asChild
          onPointerMove={onPointerMove}
          onPointerLeave={stop}
          onPointerDown={stop}
          onKeyDown={stop}
          onFocus={(e) => e.target === e.currentTarget && e.target.matches(":focus-visible") && wait()}
          onBlur={stop}
        >
          {children}
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={-8} dir="rtl" className="pointer-events-none rounded-lg bg-board-ink text-[13px] text-white">{text}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
