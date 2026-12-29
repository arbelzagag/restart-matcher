import { useEffect, useRef, useState } from "react";
import { Clock, MoreVertical, PenLine, Phone } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { WhatsAppIcon } from "@/components/admin/LecturerContactButtons";
import { normalizePhone } from "@/lib/summons";
import { stageTimeText } from "@/lib/board-cards";
import { stopProps } from "./BoardPopover";

const ACTION = "flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[12px] font-medium text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const OFF = "flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[12px] font-medium text-board-muted";

// שם הארגון — כשעומדים עליו נפתחת חלונית קטנה: איש הקשר, חיוג, וואטסאפ ותיעוד. לחיצה על השם פותחת את הפנייה, כמו כל השורה.
// במגע ובמקלדת אין ריחוף, ולכן יש ⋮ שפותח אותה חלונית (במחשב הוא מופיע רק במעבר עם Tab).
// חיוג ווואטסאפ רק נפתחים — שום הודעה לא נשלחת, ושום דבר לא נרשם.
export default function OrgQuick({ o, name, className = "", onLog }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const button = useRef(null);
  const byButton = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const digits = normalizePhone(o.contactPhone);
  const who = o.contact || "איש קשר";
  const stageTime = o.boardState === "open" ? stageTimeText(o) : "";
  const hover = (next) => (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    // השהיה בפתיחה — כדי שמעבר מהיר על הלוח לא יקפיץ חלוניות; ובסגירה — כדי להספיק להגיע אליה.
    timer.current = setTimeout(() => {
      if (next) byButton.current = false;
      setOpen(next);
    }, next ? 300 : 200);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <span className="flex min-w-0 items-center">
        <PopoverAnchor asChild>
          <span
            data-own-hover=""
            onPointerEnter={hover(true)}
            onPointerLeave={hover(false)}
            className={`min-w-0 truncate underline-offset-4 decoration-1 ${open ? "text-primary underline" : ""} ${className}`}
          >
            {name}
          </span>
        </PopoverAnchor>
        <button
          ref={button}
          type="button"
          aria-label={`קשר עם ${name}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(e) => { e.stopPropagation(); clearTimeout(timer.current); byButton.current = true; setOpen(true); }}
          onKeyDown={(e) => e.stopPropagation()}
          className="board-org-more h-8 w-8 shrink-0 place-items-center rounded-lg text-board-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </span>
      <PopoverContent
        align="start"
        sideOffset={6}
        collisionPadding={12}
        dir="rtl"
        aria-label={`קשר עם ${name}`}
        className="w-60 p-3 pb-2 duration-200"
        onPointerEnter={hover(true)}
        onPointerLeave={hover(false)}
        onOpenAutoFocus={(e) => !byButton.current && e.preventDefault()}
        onCloseAutoFocus={(e) => { e.preventDefault(); if (byButton.current) button.current?.focus(); }}
        {...stopProps}
      >
        <div className="truncate text-[14px] font-semibold text-board-ink">{who}{o.contact && <span className="font-normal text-board-muted"> · איש קשר</span>}</div>
        <div className="mt-0.5 text-[12.5px] text-board-muted">{digits ? <bdi dir="ltr" className="tabular-nums">{o.contactPhone}</bdi> : "אין מספר טלפון"}</div>
        {stageTime && <div className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-board-ink"><Clock className="h-3.5 w-3.5 shrink-0 text-board-muted" strokeWidth={2} aria-hidden="true" />{stageTime}</div>}
        <div className="mt-2 flex gap-1 border-t border-board-line pt-1.5">
          {digits ? (
            <>
              <a href={`tel:+${digits}`} aria-label={`חיוג ל${who}`} className={ACTION}><Phone className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden="true" />חיוג</a>
              <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" aria-label={`וואטסאפ ל${who}`} className={ACTION}><WhatsAppIcon />וואטסאפ</a>
            </>
          ) : (
            <>
              <span className={OFF}><Phone className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden="true" />חיוג</span>
              <span className={OFF}><WhatsAppIcon />וואטסאפ</span>
            </>
          )}
          <button type="button" onClick={onLog} className={ACTION}><PenLine className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden="true" />תיעוד</button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
