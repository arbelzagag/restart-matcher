import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// שורת כרטיסים אופקית עם גלילה עצמאית (RTL) וחיצים שמופיעים רק כשיש עוד כרטיסים מחוץ לתצוגה.
export default function BoardCarousel({ children }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ prev: false, next: false });

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    const pos = Math.abs(el.scrollLeft);
    setEdge({ prev: pos > 2, next: pos + el.clientWidth < el.scrollWidth - 2 });
  };

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [children]);

  // בכיוון RTL ״הבא״ נמצא משמאל.
  const go = (dir) => ref.current.scrollBy({ left: -dir * ref.current.clientWidth * 0.85, behavior: "smooth" });

  return (
    <div className="relative">
      <div ref={ref} onScroll={measure} className="board-scroll flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1">
        {children}
      </div>
      {edge.prev && <Arrow side="right" onClick={() => go(-1)} label="הקודם"><ChevronRight className="h-4 w-4" /></Arrow>}
      {edge.next && <Arrow side="left" onClick={() => go(1)} label="הבא"><ChevronLeft className="h-4 w-4" /></Arrow>}
    </div>
  );
}

function Arrow({ side, onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-[0_1px_4px_rgba(18,54,59,.12)] transition-colors hover:text-primary ${side === "left" ? "left-0.5" : "right-0.5"}`}
    >
      {children}
    </button>
  );
}