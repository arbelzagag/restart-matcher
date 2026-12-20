import { format } from "date-fns";
import { LECTURE_KINDS, dayCountText } from "@/lib/lectures";
import { formatDateLong } from "@/lib/lecturer-format";
import { cn } from "@/lib/utils";

// כמה הרצאות מוצגות בשמן בתא (במסך רחב); השאר — ״ועוד N״ (בלי ״+״, שמתהפך בעברית), וכולן בחלונית היום.
const MAX_CHIPS = 2;

// תא יום ביומן ההרצאות של הניהול (מוזרק ל-CalendarGrid המשותף עם יומן המרצה).
// שונה מתא המרצה: ביום אחד יכולות להיות כמה הרצאות, ולכן כל הרצאה היא שורה קטנה — אייקון + שם הלקוח —
// ולא חלוקת התא לרוחב. במובייל: נקודות בצבע המצב בלבד, והפרטים בחלונית היום.
// יום בלי הרצאות אינו כפתור — פחות עצירות מקלדת, ואין חלונית ריקה. התווית לקורא מסך: התאריך המלא והמונים לפי מצב.
export default function LectureDayCell({ day, inMonth, isToday, isPast, selected, events, onSelect }) {
  const has = events.length > 0;
  const number = (
    <span
      className={cn(
        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
        isToday ? "bg-primary text-primary-foreground" : isPast && !has ? "text-board-muted/70" : "text-board-ink"
      )}
    >
      {day.getDate()}
    </span>
  );
  const frame = "flex min-h-[60px] min-w-0 flex-col gap-1 rounded-lg border p-1 text-start md:min-h-[104px] md:p-1.5";

  if (!has) {
    return <div className={cn(frame, inMonth ? "border-board-line bg-card" : "border-transparent opacity-50")}>{number}</div>;
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-haspopup="dialog"
      aria-label={`${formatDateLong(format(day, "yyyy-MM-dd"))}, ${dayCountText(events)}`}
      className={cn(
        frame,
        "bg-card transition-colors hover:bg-board-page focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        inMonth ? "" : "opacity-60",
        selected ? "border-primary shadow-[0_0_0_2px_hsl(var(--primary)/0.2)]" : "border-board-line hover:border-board-muted/40"
      )}
    >
      {number}
      <span className="hidden min-w-0 flex-col gap-1 md:flex">
        {events.slice(0, MAX_CHIPS).map((e) => {
          const kind = LECTURE_KINDS[e.kind];
          const Icon = kind.icon;
          return (
            <span key={e.id} className={cn("flex min-w-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11.5px] font-semibold leading-tight", kind.fill)}>
              <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{e.org || e.requestedTopic || "הרצאה"}</span>
            </span>
          );
        })}
        {events.length > MAX_CHIPS && <span className="px-1 text-[11.5px] font-semibold text-board-muted">ועוד {events.length - MAX_CHIPS}</span>}
      </span>
      <span aria-hidden="true" className="mt-auto flex flex-wrap gap-1 px-0.5 pb-0.5 md:hidden">
        {events.slice(0, 4).map((e) => (
          <span key={e.id} className={cn("h-2 w-2 rounded-full", LECTURE_KINDS[e.kind].dot)} />
        ))}
      </span>
    </button>
  );
}
