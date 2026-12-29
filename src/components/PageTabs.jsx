// לשוניות אחידות לכל העמודים: קו תחתון ללשונית הפעילה, ומספר קטן לידה.
import { useRef } from "react";
import { cn } from "@/lib/utils";

export default function PageTabs({ tabs, value, onChange, label, idPrefix, panelId, className }) {
  const refs = useRef({});
  // מקלדת: חיצים בין הלשוניות (בעברית — שמאלה היא הבאה).
  const onKeyDown = (e) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex((t) => t.key === value);
    const next = tabs[(i + step + tabs.length) % tabs.length].key;
    onChange(next);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn("flex items-end gap-6 overflow-x-auto border-b border-border [scrollbar-width:none]", className)}>
      {tabs.map(({ key, label: text, count }) => {
        const on = value === key;
        return (
          <button
            key={key || "all"}
            ref={(el) => { refs.current[key] = el; }}
            id={idPrefix ? `${idPrefix}-${key}` : undefined}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={panelId}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(key)}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 text-[14.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40",
              on ? "border-primary font-bold text-foreground" : "border-transparent font-medium text-muted-foreground hover:text-foreground"
            )}
          >
            {text}
            {count != null && <span className="text-[13px] font-medium tabular-nums text-muted-foreground">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
