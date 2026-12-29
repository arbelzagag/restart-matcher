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

// פריסה כמו ביומן רגיל: הרצאות שחופפות בזמן (כל אחת תופסת SLOT_MIN דקות) מוצגות זו ליד זו.
// כל קבוצת הרצאות חופפות מתחלקת לעמודות; הרצאה נכנסת לעמודה הראשונה שהתפנתה. מקבל אירועים ממוינים לפי שעה.
export function layoutDay(events) {
  const out = [];
  let group = [];
  let cols = []; // שעת הסיום של ההרצאה האחרונה בכל עמודה
  let groupEnd = -1;
  const flush = () => {
    group.forEach((it) => out.push({ ...it, cols: cols.length }));
    group = [];
    cols = [];
  };
  for (const e of events) {
    const start = toMin(e.time);
    const end = start + SLOT_MIN;
    if (start >= groupEnd) flush();
    let col = cols.findIndex((colEnd) => colEnd <= start);
    if (col === -1) col = cols.push(end) - 1;
    else cols[col] = end;
    group.push({ e, start, col });
    groupEnd = Math.max(groupEnd, end);
  }
  flush();
  return out;
}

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
          <div className="absolute inset-y-0 end-0 start-14">
            {layoutDay(timed).map(({ e, start, col, cols }, i) => (
              // גובה מינימלי = משך התצוגה; כשהתוכן ארוך יותר (מסך צר — המיקום והסטטוס נשברים לשורות) הבלוק גדל ולא נחתך.
              // הרצאות חופפות — זו ליד זו (col מתוך cols), הראשונה בצד ההתחלה (ימין).
              <div
                key={e.id}
                className="absolute flex flex-col pe-1"
                style={{
                  top: start * (HOUR / 60) + 2,
                  minHeight: SLOT_MIN * (HOUR / 60) - 4,
                  insetInlineStart: `${(col * 100) / cols}%`,
                  width: `${100 / cols}%`,
                  zIndex: i + 1,
                }}
              >
                <EventBlock e={e} highlight={e.id === highlightId} full />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// לחיצה על אירוע פותחת את פרטי ההרצאה המלאים — מתוך הלוח, ולכן בלי ״הצג בלוח״ בחלון.
// onOpen — פתיחה אחרת (בלוח שבתוך חלון: החלון נסגר ואז נפתחים הפרטים, כדי שלא יהיה חלון מעל חלון).
function EventBlock({ e, highlight, full, onOpen }) {
  const k = KINDS[e.kind];
  const openLecture = useLectureDetails();
  return (
    <LectureOpenable
      onOpen={openLecture && e.opportunityId ? () => (onOpen ? onOpen(e) : openLecture(e.opportunityId, e, { fromCalendar: true })) : null}
      className={cn(
        "flex flex-col gap-1 overflow-hidden rounded-lg border border-border bg-card px-3 py-2",
        full && "flex-1",
        highlight && "ring-2 ring-primary/40"
      )}
    >
      <LectureCardCompact item={e} status={k.label} showDate={false} />
    </LectureOpenable>
  );
}

// אירועי היום כרשימה קצרה, בתוך אותו חלון של הלוח.
export function CalendarDayList({ events, highlightId, onOpen }) {
  if (!events.length) return <p className="text-[14px] text-muted-foreground">אין הרצאות או פניות ביום הזה</p>;
  const sorted = [...events].sort((a, b) => String(a.time || "99").localeCompare(String(b.time || "99")));
  return <div className="flex flex-col gap-2">{sorted.map((e) => <EventBlock key={e.id} e={e} highlight={e.id === highlightId} onOpen={onOpen} />)}</div>;
}
