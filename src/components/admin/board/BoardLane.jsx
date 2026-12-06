import { ChevronDown, ChevronUp } from "lucide-react";
import BoardCard from "./BoardCard";
import BoardCarousel from "./BoardCarousel";

// תת־שלב בתוך קבוצה: כותרת ממורכזת עם חץ אנכי, והכרטיסים נפתחים כלפי מטה בתוך העמודה.
export default function BoardLane({ lane, items, isUrgent, onOpen, open, onToggle }) {
  const Arrow = open ? ChevronUp : ChevronDown;
  return (
    <div className="min-w-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center justify-center gap-1.5 px-1 py-1">
        <span className="text-[13px] font-bold text-foreground">{lane.label}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${lane.history ? "bg-muted text-muted-foreground" : "bg-card text-foreground ring-1 ring-border"}`}>
          {items.length}
        </span>
        <Arrow className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="pt-1.5">
            {items.length ? (
              <BoardCarousel>
                {items.map((o) => (
                  <div key={o.id} className="w-full shrink-0 snap-start">
                    <BoardCard o={o} urgent={isUrgent(o)} history={lane.history} onOpen={() => onOpen(o)} />
                  </div>
                ))}
              </BoardCarousel>
            ) : (
              <div className="rounded-lg border border-dashed border-border px-3 py-1.5 text-center text-[12px] text-muted-foreground">אין פניות</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}