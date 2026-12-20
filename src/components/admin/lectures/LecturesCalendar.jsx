import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addMonths, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns";
import { AlertCircle, Loader2 } from "lucide-react";
import CalendarMonthHeader from "@/components/lecturer/calendar/CalendarMonthHeader";
import CalendarGrid from "@/components/lecturer/calendar/CalendarGrid";
import { adminLecturesRange } from "@/lib/lectures-fns";
import { LECTURE_KINDS, byTime } from "@/lib/lectures";
import { parseDate } from "@/lib/lecturer-format";
import { cn } from "@/lib/utils";
import LectureDayCell from "./LectureDayCell";
import LectureDayPanel from "./LectureDayPanel";

const LEGEND = ["planned", "held"];

// טווח רשת החודש (כולל ימי החודשים הסמוכים שמוצגים בשורה הראשונה והאחרונה) — זה מה שנטען מהשרת.
function gridRange(monthDate) {
  return {
    from: format(startOfWeek(startOfMonth(monthDate), { weekStartsOn: 0 }), "yyyy-MM-dd"),
    to: format(endOfWeek(endOfMonth(monthDate), { weekStartsOn: 0 }), "yyyy-MM-dd"),
  };
}
const rangeQuery = (monthDate, lecturerIds) => {
  const { from, to } = gridRange(monthDate);
  return {
    queryKey: ["lectures", "range", from, to, lecturerIds],
    queryFn: () => adminLecturesRange({ data: { from, to, lecturerIds } }),
  };
};

// יומן חודשי — ברירת המחדל של לוח ההרצאות: הרצאות מתוכננות ושהתקיימו.
// טעינה לפי חודש: כל חודש נטען מהשרת רק כשמגיעים אליו, נשמר בזיכרון (React Query), והחודשים הסמוכים
// נטענים מראש ברקע — כך שהדפדוף מהיר בלי לטעון את כל המאגר.
// הרשת, כותרת החודש והמעבר בין חודשים — הרכיבים הקיימים של יומן המרצה; תא היום והחלונית ייעודיים לניהול.
export default function LecturesCalendar({ month, onMonthChange, status, lecturerIds, nameOf, today, onOpen }) {
  const [openDate, setOpenDate] = useState(null);
  const monthDate = parseDate(`${month}-01`);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery(rangeQuery(monthDate, lecturerIds));

  useEffect(() => {
    [-1, 1].forEach((n) => queryClient.prefetchQuery(rangeQuery(addMonths(monthDate, n), lecturerIds)));
  }, [month, lecturerIds]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = useMemo(() => (data || []).filter((l) => status === "all" || l.kind === status), [data, status]);
  const byDate = useMemo(() => {
    const m = new Map();
    [...visible].sort(byTime).forEach((l) => m.set(l.day, [...(m.get(l.day) || []), l]));
    return m;
  }, [visible]);

  const inMonth = visible.filter((l) => l.day.startsWith(month)).length;
  const shift = (n) => onMonthChange(format(addMonths(monthDate, n), "yyyy-MM"));

  return (
    <div className="rounded-xl border border-board-line bg-card p-3 md:p-5">
      <CalendarMonthHeader month={monthDate} onPrev={() => shift(-1)} onNext={() => shift(1)} onToday={() => onMonthChange(today.slice(0, 7))} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        {/* סיכום החודש — מוכרז בכל מעבר חודש, כדי שגם מי שלא רואה את הרשת יידע מה יש בו. */}
        <p aria-live="polite" className="inline-flex items-center gap-1.5 text-[13px] text-board-muted">
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" /> טוען את החודש…
            </>
          ) : isError ? (
            <>
              <AlertCircle className="h-3.5 w-3.5 text-signal-urgent" aria-hidden="true" /> לא הצלחנו לטעון את החודש.
              <button type="button" onClick={() => refetch()} className="font-semibold text-primary hover:underline">
                נסו שוב
              </button>
            </>
          ) : inMonth ? (
            <>
              <span className="font-bold text-board-ink">{inMonth}</span> {inMonth === 1 ? "הרצאה" : "הרצאות"} בחודש הזה
            </>
          ) : (
            "אין הרצאות בחודש הזה"
          )}
        </p>
        {/* מקרא — טקסט ודוגמית צבע בלבד, בלי מסגרת, כדי שלא ייראה כמו מסנן לחיץ. */}
        <ul className="flex items-center gap-3.5" aria-label="מקרא">
          {LEGEND.map((k) => {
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
      <div className={cn("mt-3 transition-opacity", isLoading && "opacity-60")} aria-busy={isLoading}>
        <CalendarGrid month={monthDate} byDate={byDate} today={today} selectedDate={openDate} onSelect={setOpenDate} Cell={LectureDayCell} />
      </div>
      <LectureDayPanel date={openDate} lectures={byDate.get(openDate) || []} nameOf={nameOf} onOpen={onOpen} onClose={() => setOpenDate(null)} />
    </div>
  );
}
