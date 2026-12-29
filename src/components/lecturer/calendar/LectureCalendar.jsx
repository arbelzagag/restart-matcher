import { useMemo, useState } from "react";
import { addMonths, format, startOfMonth } from "date-fns";
import { formatDateLong, parseDate } from "@/lib/lecturer-format";
import CalendarMonthHeader from "@/components/lecturer/calendar/CalendarMonthHeader";
import CalendarLegend from "@/components/lecturer/calendar/CalendarLegend";
import CalendarGrid from "@/components/lecturer/calendar/CalendarGrid";
import { CalendarDayList } from "@/components/lecturer/calendar/CalendarDayTimeline";
import CalendarDaySheet from "@/components/lecturer/calendar/CalendarDaySheet";

// לוח הרצאות חודשי — משמש גם כמסך מלא וגם בשכבה מתוך פנייה.
// inline: היום שנבחר מוצג ליד הלוח, באותו חלון; אחרת הוא נפתח בחלונית צד.
// focusDate: היום שנפתח ומודגש; highlightId: האירוע שממנו נפתח הלוח.
export default function LectureCalendar({ events, focusDate, highlightId, inline = false, onOpenEvent }) {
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

  const calendar = (
    <div className="flex min-w-0 flex-col gap-4">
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
          if (!inline) setOpenDate(k);
        }}
      />
    </div>
  );

  if (inline)
    return (
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
        {calendar}
        <section aria-live="polite" className="min-w-0">
          <h3 className="mb-3 text-[15px] font-bold text-foreground">{formatDateLong(selected)}</h3>
          <CalendarDayList events={byDate.get(selected) || []} highlightId={highlightId} onOpen={onOpenEvent} />
        </section>
      </div>
    );

  return (
    <>
      {calendar}
      <CalendarDaySheet date={openDate} events={byDate.get(openDate) || []} highlightId={highlightId} onClose={() => setOpenDate(null)} />
    </>
  );
}
