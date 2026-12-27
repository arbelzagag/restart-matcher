import { KINDS } from "@/lib/calendar-kinds";
import { cn } from "@/lib/utils";

// תא יום: ריק אם אין הרצאה; מלא בצבע המצב, ומחולק לרוחב כשיש כמה הרצאות. הטקסט — שם הלקוח.
export default function CalendarDayCell({ day, inMonth, isToday, isPast, selected, highlighted, events, onSelect }) {
  const has = events.length > 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${day.getDate()}${has ? `, ${events.length} אירועים` : ""}`}
      className={cn(
        "relative flex min-h-[64px] overflow-hidden rounded-xl border text-start transition-all duration-200 md:min-h-[104px]",
        inMonth ? "bg-white" : "bg-transparent opacity-50",
        selected ? "border-[#00ACC1] shadow-[0_0_0_2px_rgba(0,172,193,0.25)]" : "border-[#e3ecee] hover:border-[#b5e2e8]",
        highlighted && "ring-2 ring-[#d99a1e] ring-offset-1"
      )}
    >
      {has && (
        <span className="absolute inset-0 flex">
          {events.map((e) => (
            <span key={e.id} className={cn("flex min-w-0 flex-1 items-end p-1.5 md:p-2", KINDS[e.kind].fill)}>
              <span className="hidden w-full truncate text-[12px] font-semibold md:block">{e.org || "לקוח טרם נקבע"}</span>
            </span>
          ))}
        </span>
      )}
      <span
        className={cn(
          "relative m-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-semibold md:m-2",
          isToday ? "bg-[#00707a] text-white" : isPast && !has ? "text-[#9aabae]" : "text-[#25383D]"
        )}
      >
        {day.getDate()}
      </span>
    </button>
  );
}