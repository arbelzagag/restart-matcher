import { useEffect, useRef, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import { stopProps } from "./BoardPopover";
import LecturerAvatar from "./LecturerAvatar";
import { PrefBadge, PrefStar } from "./CardCounters";

// תמונת מרצה בלבד. בריחוף (ובמגע או במקלדת: בלחיצה) נפתחת חלונית קטנה עם השם, ומתחתיו children (פונקציה שמקבלת סגירה).
export default function FacePopover({ lecturer, preferred, label, size = 36, children }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const anchor = useRef(null);
  const byKeyboard = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  const name = lecturer?.name || "מרצה";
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
          aria-label={`${name}${preferred ? ", העדפת הלקוח" : ""} — ${label}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            clearTimeout(timer.current);
            byKeyboard.current = e.detail === 0;
            setOpen(true);
          }}
          className="relative shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
        >
          <LecturerAvatar lecturer={lecturer} size={size} />
          {preferred && <PrefBadge />}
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
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}
