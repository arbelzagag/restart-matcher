import { useMemo, useState } from "react";
import { addMonths, format } from "date-fns";
import CalendarMonthHeader from "@/components/lecturer/calendar/CalendarMonthHeader";
import CalendarGrid from "@/components/lecturer/calendar/CalendarGrid";
import { KIND_ORDER, LECTURE_KINDS, sortPlanned } from "@/lib/lectures";
import { parseDate } from "@/lib/lecturer-format";
import { cn } from "@/lib/utils";
import LectureDayCell from "./LectureDayCell";
import LectureDayPanel from "./LectureDayPanel";

// יומן חודשי של כל ההרצאות — מתוכננות ושהתקיימו, לפי המסננים של המסך (חיפוש, מצב ומרצה).
// הרשת, כותרת החודש והמעבר בין חודשים — הרכיבים הקיימים של יומן המרצה; רק תא היום והחלונית ייעודיים לניהול.
// month — ״YYYY-MM״, נשמר במצב המסך, כך שחזרה מעמוד פנייה מחזירה לאותו חודש.
export default function LecturesCalendar({ lectures, month, onMonthChange, nameOf, today, onOpen }) {
  const [openDate, setOpenDate] = useState(null);
  const monthDate = parseDate(`${month}-01`);

  const byDate = useMemo(() => {
    const m = new Map();
    sortPlanned(lectures.filter((l) => l.day)).forEach((l) => m.set(l.day, [...(m.get(l.day) || []), l]));
    return m;
  }, [lectures]);

  const inMonth = lectures.filter((l) => l.day.startsWith(month));
  const undated = lectures.filter((l) => !l.day).length;
  const shift = (n) => onMonthChange(format(addMonths(monthDate, n), "yyyy-MM"));

  return (
    <div className="rounded-xl border border-board-line bg-card p-3 md:p-5">
      <CalendarMonthHeader month={monthDate} onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => onMonthChange(today.slice(0, 7))} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        {/* סיכום החודש — מוכרז בכל מעבר חודש, כדי שגם מי שלא רואה את הרשת יידע מה יש בו. */}
        <p aria-live="polite" className="text-[13px] text-board-muted">
          {inMonth.length ? (
            <>
              <span className="font-bold text-board-ink">{inMonth.length}</span> {inMonth.length === 1 ? "הרצאה" : "הרצאות"} בחודש הזה
            </>
          ) : (
            "אין הרצאות בחודש הזה"
          )}
          {undated > 0 && ` · ${undated === 1 ? "הרצאה אחת" : `${undated} הרצאות`} ללא מועד מוצגות ברשימה בלבד`}
        </p>
        {/* מקרא — טקסט ודוגמית צבע בלבד, בלי מסגרת, כדי שלא ייראה כמו מסנן לחיץ. */}
        <ul className="flex items-center gap-3.5" aria-label="מקרא">
          {KIND_ORDER.map((k) => {
            const kind = LECTURE_KINDS[k];
            const Icon = kind.icon;
            return (
              <li key={k} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-board-muted">
                <span aria-hidden="true" className={cn("flex h-4 w-4 items-center justify-center rounded", kind.fill)}>
                  <Icon className="h-3 w-3" />
                </span>
                {kind.label}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-3">
        <CalendarGrid month={monthDate} byDate={byDate} today={today} selectedDate={openDate} onSelect={setOpenDate} Cell={LectureDayCell} />
      </div>
      <LectureDayPanel
        date={openDate}
        lectures={byDate.get(openDate) || []}
        nameOf={nameOf}
        today={today}
        onOpen={onOpen}
        onClose={() => setOpenDate(null)}
      />
    </div>
  );
}
