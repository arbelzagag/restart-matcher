import InquiryNumber from "@/components/admin/InquiryNumber";
import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, MapPin, User, Video } from "lucide-react";
import { LECTURE_KINDS, byTime, lectureLabel } from "@/lib/lectures";
import { cn } from "@/lib/utils";

// ציר שעות ליום אחד בלוח ההרצאות של הניהול — כמו ביומן המרצה (CalendarDayTimeline): 24 שעות,
// והגלילה נפתחת בהרצאה הראשונה. ההבדל: אצל האדמין יש כמה מרצים באותו יום, ולכן הרצאות חופפות
// מוצגות זו לצד זו בעמודות (כמו ביומני Google/Outlook), ולא זו על גבי זו.
// אין שדה משך הרצאה בנתונים — כל הרצאה מוצגת כשעה וחצי (אותה הנחה כמו ביומן המרצה).
// כל הרצאה היא קישור לעמוד הפנייה; סדר הקישורים בדף לפי השעה, כך שגם קורא מסך עובר עליהן לפי הסדר.
const HOUR = 64; // גובה שעה בפיקסלים
const SLOT_MIN = 90;
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const toMin = (t) => {
  const [h, m] = String(t).split(":").map(Number);
  return h * 60 + (m || 0);
};

// חלוקה לעמודות: הרצאות שחופפות (ישירות או בשרשרת) יוצרות אשכול; בכל אשכול כל הרצאה מקבלת את העמודה
// הפנויה הראשונה, וכל ההרצאות באשכול חולקות את אותו מספר עמודות.
function layout(timed) {
  const placed = [];
  let cluster = [];
  let clusterEnd = -1;
  const flush = () => {
    const ends = [];
    cluster.forEach((p) => {
      let col = ends.findIndex((end) => end <= p.start);
      if (col === -1) col = ends.push(0) - 1;
      ends[col] = p.start + SLOT_MIN;
      p.col = col;
    });
    cluster.forEach((p) => placed.push({ ...p, cols: ends.length }));
    cluster = [];
  };
  timed.forEach((l) => {
    const start = toMin(l.time);
    if (cluster.length && start >= clusterEnd) flush();
    cluster.push({ l, start });
    clusterEnd = Math.max(cluster.length > 1 ? clusterEnd : -1, start + SLOT_MIN);
  });
  if (cluster.length) flush();
  return placed;
}

export default function LectureDayTimeline({ lectures, nameOf, onOpen }) {
  const ref = useRef(null);
  const timed = lectures.filter((l) => l.time).sort(byTime);
  const untimed = lectures.filter((l) => !l.time);
  const first = timed[0] ? toMin(timed[0].time) : 8 * 60;

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = Math.max(0, (first - 30) * (HOUR / 60));
  }, [first]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {untimed.length > 0 && (
        <div className="flex flex-col gap-2 border-b border-board-line px-4 py-3">
          <span className="text-[12px] font-semibold text-board-muted">ללא שעה</span>
          {untimed.map((l) => (
            <Block key={l.id} l={l} lecturerName={nameOf(l.lecturer)} onOpen={onOpen} />
          ))}
        </div>
      )}
      <div ref={ref} className="min-h-0 flex-1 overflow-y-auto px-4">
        <div className="relative" style={{ height: 24 * HOUR }}>
          {HOURS.map((h) => (
            <div key={h} aria-hidden="true" className="absolute inset-x-0 flex items-start gap-3" style={{ top: h * HOUR }}>
              <span className="w-11 -translate-y-2 text-[12px] tabular-nums text-board-muted">{String(h).padStart(2, "0")}:00</span>
              <span className="mt-px h-px flex-1 bg-board-line" />
            </div>
          ))}
          <div className="absolute inset-y-0 end-0 start-14">
            {layout(timed).map(({ l, start, col, cols }) => (
              <div
                key={l.id}
                className="absolute pe-1"
                style={{
                  top: start * (HOUR / 60) + 2,
                  height: SLOT_MIN * (HOUR / 60) - 4,
                  insetInlineStart: `${(col / cols) * 100}%`,
                  width: `${100 / cols}%`,
                }}
              >
                <Block l={l} lecturerName={nameOf(l.lecturer)} onOpen={onOpen} full narrow={cols > 2} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Block({ l, lecturerName, onOpen, full = false, narrow = false }) {
  const kind = LECTURE_KINDS[l.kind];
  const virtual = l.format === "virtual";
  const place = virtual ? "הרצאה מקוונת" : String(l.location || "").trim();
  const label = [l.org || "הרצאה", l.number && `פנייה ${l.number}`, l.time, lectureLabel(l), l.topic, lecturerName && `מרצה: ${lecturerName}`, place].filter(Boolean).join(", ");
  return (
    <Link
      to="/inquiries/$id"
      params={{ id: l.id }}
      search={{ from: "lectures" }}
      onClick={onOpen}
      aria-label={label}
      title={label}
      className={cn(
        "flex flex-col gap-0.5 overflow-hidden rounded-lg border-s-4 px-2.5 py-1.5 shadow-sm transition-[filter] hover:brightness-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        kind.fill,
        kind.bar,
        full && "h-full"
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 truncate text-[13.5px] font-bold leading-tight">{l.org || "הרצאה"}</span>
        {!narrow && <span className="shrink-0 text-[11px] font-semibold opacity-80">{lectureLabel(l)}</span>}
      </span>
      {l.topic && <span className="truncate text-[12.5px] opacity-90">{l.topic}</span>}
      <span className="flex min-w-0 flex-wrap gap-x-2.5 text-[11.5px] opacity-85">
        {!narrow && <InquiryNumber number={l.number} />}
        {l.time && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span dir="ltr" className="tabular-nums">{l.time}</span>
          </span>
        )}
        {lecturerName && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <User className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{lecturerName}</span>
          </span>
        )}
        {place && !narrow && (
          <span className="inline-flex min-w-0 items-center gap-1">
            {virtual ? <Video className="h-3 w-3 shrink-0" aria-hidden="true" /> : <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />}
            <span className="truncate">{place}</span>
          </span>
        )}
      </span>
    </Link>
  );
}
