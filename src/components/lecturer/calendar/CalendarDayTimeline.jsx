import { useEffect, useRef } from "react";
import LectureCardCompact from "@/components/lecturer/LectureCardCompact";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { useLectureDetails } from "@/lib/lecture-details-context";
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
            // גובה מינימלי = משך התצוגה; כשהתוכן ארוך יותר (מסך צר — המיקום והסטטוס נשברים לשורות) הבלוק גדל ולא נחתך.
            <div
              key={e.id}
              className="absolute end-0 start-14 flex flex-col pe-1"
              style={{ top: toMin(e.time) * (HOUR / 60) + 2, minHeight: SLOT_MIN * (HOUR / 60) - 4, zIndex: i + 1 }}
            >
              <EventBlock e={e} highlight={e.id === highlightId} full />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// לחיצה על אירוע פותחת את פרטי ההרצאה המלאים — מתוך הלוח, ולכן בלי ״הצג בלוח״ בחלון.
function EventBlock({ e, highlight, full }) {
  const k = KINDS[e.kind];
  const openLecture = useLectureDetails();
  return (
    <LectureOpenable
      onOpen={openLecture && e.opportunityId ? () => openLecture(e.opportunityId, e, { fromCalendar: true }) : null}
      className={cn(
        "flex flex-col gap-1 overflow-hidden rounded-xl border-r-4 px-3 py-2 shadow-sm",
        k.fill,
        k.bar,
        full && "flex-1",
        highlight && "ring-2 ring-[#d99a1e]"
      )}
    >
      <LectureCardCompact item={e} status={k.label} showDate={false} inherit />
    </LectureOpenable>
  );
}