import { ChevronDown } from "lucide-react";
import BoardCard from "./BoardCard";
import BoardCarousel from "./BoardCarousel";

// תת־שלב בתוך קבוצה: כותרת קטנה שנפתחת/נסגרת, מונה, וקרוסלת כרטיסים עם גלילה אופקית.
export default function BoardLane({ lane, items, isUrgent, onOpen, open, onToggle }) {
  return (
    <div className="min-w-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 px-1 py-1 text-start">
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${open ? "" : "rotate-90"}`} />
        <span className="text-[13px] font-bold text-foreground">{lane.label}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${lane.history ? "bg-muted text-muted-foreground" : "bg-card text-foreground ring-1 ring-border"}`}>
          {items.length}
        </span>
      </button>
      {open && (
        <div className="mt-1.5">
          {items.length ? (
            <BoardCarousel>
              {items.map((o) => (
                <div key={o.id} className="w-[228px] shrink-0 snap-start">
                  <BoardCard o={o} urgent={isUrgent(o)} history={lane.history} onOpen={() => onOpen(o)} />
                </div>
              ))}
            </BoardCarousel>
          ) : (
            <div className="rounded-lg border border-dashed border-border px-3 py-1.5 text-center text-[12px] text-muted-foreground">אין פניות</div>
          )}
        </div>
      )}
    </div>
  );
}