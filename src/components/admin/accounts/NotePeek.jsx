// סימן קטן ליד שם הלקוח: יש הערה. כשעומדים עליו (או לוחצים) — הטקסט של ״על הלקוח״.
import { useRef } from "react";
import { StickyNote } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { useHoverOpen } from "@/lib/use-hover-open";

export default function NotePeek({ note, name }) {
  const { open, setOpen, clicked, hover } = useHoverOpen();
  const button = useRef(null);
  return (
    <Popover open={open} onOpenChange={(next) => setOpen(next)}>
      <PopoverAnchor asChild>
        <button ref={button} type="button" aria-label={`על הלקוח: ${name}`} aria-haspopup="dialog" aria-expanded={open} {...hover}
          onClick={(e) => { e.stopPropagation(); setOpen(true, true); }}
          className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded text-board-match transition-colors hover:bg-board-match-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          <StickyNote className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        </button>
      </PopoverAnchor>
      <PopoverContent align="start" sideOffset={4} collisionPadding={12} dir="rtl" aria-label="על הלקוח" className="w-72 p-3.5 duration-200" {...hover}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onInteractOutside={(e) => button.current?.contains(e.target) && e.preventDefault()}
        onCloseAutoFocus={(e) => { e.preventDefault(); if (clicked.current) button.current?.focus(); }}>
        <div className="text-[12.5px] text-muted-foreground">על הלקוח</div>
        <p className="mt-1 max-h-60 overflow-y-auto whitespace-pre-line break-words text-[14px] leading-relaxed text-foreground">{note}</p>
      </PopoverContent>
    </Popover>
  );
}
