import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

// הכרטיס כולו פותח את הפנייה — לחיצה בתוך חלונית או על כפתור בכרטיס לא תגיע אליו.
export const stop = (e) => e.stopPropagation();
export const stopProps = { onClick: stop, onKeyDown: stop };

// חלונית קטנה מתוך הכרטיס: כותרת בצבע של מה שנלחץ (מונה, תפריט), וגוף לבן.
export default function BoardPopover({ trigger, title, headClass, children, width = "w-72", align = "start" }) {
  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align={align} sideOffset={6} className={`${width} overflow-hidden p-0`} {...stopProps}>
        <div className={`px-3 py-2 text-[13.5px] font-bold ${headClass}`}>{title}</div>
        <div className="divide-y divide-border">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

// שורה אחת בחלונית: שם/כותרת מימין, הערה קצרה מתחת, ופעולה משמאל.
export function PopoverRow({ name, note, children }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-semibold text-board-ink">{name}</div>
        {note && <div className="truncate text-[12px] text-board-muted">{note}</div>}
      </div>
      {children}
    </div>
  );
}
