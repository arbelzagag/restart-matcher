import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const ITEM = 40;

// עמודת גלילה בסגנון טיימר בטלפון — הערך שנעצר במרכז הוא הנבחר.
export default function WheelColumn({ items, value, onChange, label }) {
  const ref = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    const i = Math.max(0, items.indexOf(value));
    if (ref.current) ref.current.scrollTop = i * ITEM;
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!ref.current) return;
      const i = Math.min(items.length - 1, Math.max(0, Math.round(ref.current.scrollTop / ITEM)));
      if (items[i] !== value) onChange(items[i]);
    }, 80);
  };

  const jump = (i) => ref.current?.scrollTo({ top: i * ITEM, behavior: "smooth" });

  return (
    <div ref={ref} onScroll={onScroll} role="listbox" aria-label={label}
      className="h-[200px] w-16 snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div style={{ height: ITEM * 2 }} />
      {items.map((it, i) => (
        <button key={it} type="button" role="option" aria-selected={it === value} onClick={() => jump(i)}
          className={cn("flex h-10 w-full snap-center items-center justify-center text-[22px] tabular-nums transition-all",
            it === value ? "font-bold text-foreground" : "text-muted-foreground/50")}>
          {it}
        </button>
      ))}
      <div style={{ height: ITEM * 2 }} />
    </div>
  );
}