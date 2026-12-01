import { KINDS } from "@/lib/calendar-kinds";
import { cn } from "@/lib/utils";

// תא יום: מספר היום, ואירועים — תגיות במסך רחב, נקודות בצר.
export default function CalendarDayCell({ day, inMonth, isToday, isPast, selected, highlighted, events, onSelect }) {
  const shown = events.slice(0, 2);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${day.getDate()}${events.length ? `, ${events.length} אירועים` : ""}`}
      className={cn(
        "flex min-h-[64px] flex-col items-stretch gap-1 rounded-xl border p-1.5 text-start transition-colors md:min-h-[104px] md:p-2",
        inMonth ? "bg-white" : "bg-transparent opacity-50",
        selected ? "border-[#00ACC1] shadow-[0_0_0_2px_rgba(0,172,193,0.25)]" : "border-[#e3ecee] hover:border-[#b5e2e8]",
        highlighted && "ring-2 ring-[#d99a1e] ring-offset-1"
      )}
    >
      <span
        className={cn(
          "inline-flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-semibold",
          isToday ? "bg-[#00707a] text-white" : isPast ? "text-[#9aabae]" : "text-[#25383D]"
        )}
      >
        {day.getDate()}
      </span>
      <span className="hidden flex-col gap-1 md:flex">
        {shown.map((e) => {
          const { icon: Icon, chip } = KINDS[e.kind];
          return (
            <span key={e.id} className={`flex items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${chip}`}>
              <Icon className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate">{e.time ? `${e.time} ` : ""}{e.topic || e.org}</span>
            </span>
          );
        })}
        {events.length > 2 && <span className="text-[11px] text-[#5d7378]">+{events.length - 2} נוספים</span>}
      </span>
      <span className="flex flex-wrap gap-1 md:hidden">
        {events.map((e) => (
          <span key={e.id} className={`h-2 w-2 rounded-full ${KINDS[e.kind].dot}`} />
        ))}
      </span>
    </button>
  );
}