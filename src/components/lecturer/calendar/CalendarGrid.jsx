import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, format, isSameMonth } from "date-fns";
import CalendarDayCell from "@/components/lecturer/calendar/CalendarDayCell";

const WEEKDAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const key = (d) => format(d, "yyyy-MM-dd");

// רשת חודשית, שבוע שמתחיל ביום ראשון (בכיוון ימין-לשמאל).
// Cell — רכיב תא היום. ברירת המחדל היא תא יומן המרצה; מסך ״לוח הרצאות״ בניהול מעביר תא משלו (LectureDayCell)
// עם אותם props. כך הרשת משותפת לשני היומנים, ויומן המרצה לא משתנה.
export default function CalendarGrid({ month, byDate, today, selectedDate, highlightDate, onSelect, Cell = CalendarDayCell }) {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(month), { weekStartsOn: 0 });
  const days = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-muted-foreground md:gap-2">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5 md:gap-2">
        {days.map((d) => {
          const k = key(d);
          return (
            <Cell
              key={k}
              day={d}
              inMonth={isSameMonth(d, month)}
              isToday={k === today}
              isPast={k < today}
              selected={k === selectedDate}
              highlighted={k === highlightDate}
              events={byDate.get(k) || []}
              onSelect={() => onSelect(k)}
            />
          );
        })}
      </div>
    </div>
  );
}