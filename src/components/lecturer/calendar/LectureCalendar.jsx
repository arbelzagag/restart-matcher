import { useMemo, useState } from "react";
import { addMonths, format, startOfMonth } from "date-fns";
import { parseDate } from "@/lib/lecturer-format";
import CalendarMonthHeader from "@/components/lecturer/calendar/CalendarMonthHeader";
import CalendarLegend from "@/components/lecturer/calendar/CalendarLegend";
import CalendarGrid from "@/components/lecturer/calendar/CalendarGrid";
import CalendarDaySheet from "@/components/lecturer/calendar/CalendarDaySheet";

// לוח הרצאות חודשי — משמש גם כמסך מלא וגם בשכבה מתוך פנייה.
// focusDate: היום שנפתח ומודגש; highlightId: האירוע שממנו נפתח הלוח.
export default function LectureCalendar({ events, focusDate, highlightId, wide = false, footer = null }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const [month, setMonth] = useState(() => startOfMonth(parseDate(focusDate) || new Date()));
  const [selected, setSelected] = useState(focusDate || today);

  const byDate = useMemo(() => {
    const m = new Map();
    for (const e of events) m.set(e.date, [...(m.get(e.date) || []), e]);
    return m;
  }, [events]);

  const [openDate, setOpenDate] = useState(null);

  const select = (k) => {
    setSelected(k);
    setMonth(startOfMonth(parseDate(k)));
  };

  return (
    <div className="flex flex-col gap-4">
      <CalendarMonthHeader
        month={month}
        onPrev={() => setMonth((m) => addMonths(m, -1))}
        onNext={() => setMonth((m) => addMonths(m, 1))}
        onToday={() => select(today)}
      />
      <CalendarLegend />
      <CalendarGrid
        month={month}
        byDate={byDate}
        today={today}
        selectedDate={selected}
        highlightDate={focusDate}
        onSelect={(k) => {
          select(k);
          setOpenDate(k);
        }}
      />
      {footer}
      <CalendarDaySheet date={openDate} events={byDate.get(openDate) || []} highlightId={highlightId} onClose={() => setOpenDate(null)} />
    </div>
  );
}