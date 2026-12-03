import { useEffect, useRef } from "react";
import { MapPin, Clock } from "lucide-react";
import { KINDS } from "@/lib/calendar-kinds";
import { cn } from "@/lib/utils";

const HOUR = 64; // גובה שעה בפיקסלים
const SLOT_MIN = 90; // משך תצוגה להרצאה (אין משך בנתונים)
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};

// ציר שעות ליום אחד — הגלילה נפתחת בהרצאה הראשונה.
export default function CalendarDayTimeline({ events, highlightId }) {
  const ref = useRef(null);
  const timed = events.filter((e) => e.time).sort((a, b) => toMin(a.time) - toMin(b.time));
  const untimed = events.filter((e) => !e.time);
  const first = timed[0] ? toMin(timed[0].time) : 8 * 60;

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = Math.max(0, (first - 30) * (HOUR / 60));
  }, [first]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {untimed.length > 0 && (
        <div className="flex flex-col gap-2 border-b border-[#e3ecee] px-5 py-3">
          <span className="text-[12px] font-semibold text-[#7a8d91]">ללא שעה</span>
          {untimed.map((e) => <EventBlock key={e.id} e={e} highlight={e.id === highlightId} />)}
        </div>
      )}
      <div ref={ref} className="min-h-0 flex-1 overflow-y-auto scroll-smooth px-5">
        <div className="relative" style={{ height: 24 * HOUR }}>
          {HOURS.map((h) => (
            <div key={h} className="absolute inset-x-0 flex items-start gap-3" style={{ top: h * HOUR }}>
              <span className="w-11 -translate-y-2 text-[12px] tabular-nums text-[#8a9ca0]">{String(h).padStart(2, "0")}:00</span>
              <span className="mt-px h-px flex-1 bg-[#e8eff0]" />
            </div>
          ))}
          {timed.map((e, i) => (
            <div
              key={e.id}
              className="absolute end-0 start-14 pe-1"
              style={{ top: toMin(e.time) * (HOUR / 60) + 2, height: SLOT_MIN * (HOUR / 60) - 4, zIndex: i + 1 }}
            >
              <EventBlock e={e} highlight={e.id === highlightId} full />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EventBlock({ e, highlight, full }) {
  const k = KINDS[e.kind];
  return (
    <div
      className={cn(
        "flex flex-col gap-1 overflow-hidden rounded-xl border-r-4 px-3 py-2 shadow-sm",
        k.fill,
        k.bar,
        full && "h-full",
        highlight && "ring-2 ring-[#d99a1e]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="m-0 truncate text-[14px] font-bold">{e.org || e.topic || "הרצאה"}</p>
        <span className="shrink-0 text-[11px] font-semibold opacity-80">{k.label}</span>
      </div>
      {e.org && e.topic && <p className="m-0 truncate text-[13px] opacity-90">{e.topic}</p>}
      <div className="flex flex-wrap gap-x-3 text-[12px] opacity-80">
        {e.time && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{e.time}</span>}
        {e.location && <span className="inline-flex min-w-0 items-center gap-1"><MapPin className="h-3 w-3" /><span className="truncate">{e.location}</span></span>}
      </div>
    </div>
  );
}