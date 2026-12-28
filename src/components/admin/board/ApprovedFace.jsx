import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { scoreLecturer } from "@/lib/lecturer-ranking";
import { approvalValid, slotText } from "@/lib/approval-validity";
import { pastDateError } from "@/lib/assign-gate";
import { stopProps } from "./BoardPopover";
import LecturerAvatar from "./LecturerAvatar";
import { PrefStar } from "./CardCounters";

// מרצה שאישר זמינות — תמונה בלבד. בריחוף (ובמגע או במקלדת: בלחיצה) נפתחת חלונית קטנה עם השם, ההתאמה והשיבוץ.
export default function ApprovedFace({ o, invite, lecturer, preferred, onAssign, onOpen, size = 36 }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const anchor = useRef(null);
  const byKeyboard = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  const name = lecturer?.name || "מרצה";
  // מועד שעבר — אין שיבוץ מהלוח; קובעים מועד חדש בתוך הפנייה.
  const past = !!pastDateError(o.date);
  const valid = approvalValid(invite, o) && !past;
  const { matched, total } = scoreLecturer(lecturer || {}, o.valueNames || []);
  const hover = (next) => (e) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    // השהיה קצרה בסגירה — כדי להספיק לעבור מהתמונה אל החלונית.
    timer.current = setTimeout(() => {
      if (next) byKeyboard.current = false;
      setOpen(next);
    }, next ? 80 : 180);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <button
          ref={anchor}
          type="button"
          aria-label={`${name}${preferred ? ", העדפת הלקוח" : ""} — פרטים ושיבוץ`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
          onClick={(e) => {
            clearTimeout(timer.current);
            byKeyboard.current = e.detail === 0;
            setOpen(true);
          }}
          className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
        >
          <LecturerAvatar lecturer={lecturer} size={size} />
          {preferred && (
            <span aria-hidden="true" className="absolute -bottom-1 -start-1 grid h-[17px] w-[17px] place-items-center rounded-full bg-card text-board-pref">
              <Star className="h-3 w-3 fill-current" />
            </span>
          )}
        </button>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        sideOffset={6}
        collisionPadding={12}
        dir="rtl"
        aria-label={name}
        className="w-56 p-3 duration-200"
        onPointerEnter={hover(true)}
        onPointerLeave={hover(false)}
        onOpenAutoFocus={(e) => !byKeyboard.current && e.preventDefault()}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (byKeyboard.current) anchor.current?.focus();
        }}
        onInteractOutside={(e) => anchor.current?.contains(e.target) && e.preventDefault()}
        {...stopProps}
      >
        <div className="flex items-center gap-1.5 text-[14px] font-semibold text-board-ink">
          <LecturerLink lecturerId={lecturer?.id} title={`לכרטיס של ${name}`} className="min-w-0 truncate">{name}</LecturerLink>
          {preferred && <PrefStar />}
        </div>
        <div className="mt-0.5 text-[12.5px] leading-snug text-board-muted">
          {preferred && <div>העדפת הלקוח</div>}
          <div>{total ? `${matched.length} מתוך ${total} ערכים תואמים` : "לא נבחרו ערכים ללקוח"}</div>
        </div>
        {past && <div className="mt-1 text-[12.5px] font-semibold leading-snug text-signal-risk">המועד עבר · יש לקבוע מועד חדש</div>}
        {!valid && !past && (
          <div className="mt-1 text-[12.5px] font-semibold leading-snug text-signal-risk">
            אישור למועד קודם{slotText(invite) && <> · <bdi className="tabular-nums">{slotText(invite)}</bdi></>}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            if (valid) onAssign(invite.lecturerId);
            else onOpen();
          }}
          className={`mt-2.5 inline-flex min-h-8 w-full items-center justify-center rounded-lg text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${valid ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-board-line bg-card text-board-ink hover:bg-secondary"}`}
        >
          {valid ? "שיבוץ" : past ? "לפנייה ←" : "לבקשת אישור בפנייה ←"}
        </button>
      </PopoverContent>
    </Popover>
  );
}
