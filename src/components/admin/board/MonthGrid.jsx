import { WEEK_LETTERS, fmtDay, monthGridOf } from "@/lib/board-overview";
import DayPopover from "./DayPopover";

// תצוגת החודש: רשת שקטה, נקודה מלאה להרצאה סגורה ועיגול חלול למועד בלי מרצה. לחיצה על יום פותחת את פרטיו.
export default function MonthGrid({ opps, lecturerOf }) {
  const days = monthGridOf(opps);
  return (
    <div className="mt-2 flex-1">
      <div className="grid grid-cols-7 text-center text-[12px] text-board-muted">
        {WEEK_LETTERS.map((l) => <span key={l} className="pb-1">{l}</span>)}
      </div>
      <ol className="grid grid-cols-7 gap-0.5">
        {days.map((d) => <MonthDay key={d.day} d={d} lecturerOf={lecturerOf} />)}
      </ol>
    </div>
  );
}

function MonthDay({ d, lecturerOf }) {
  const closed = d.events.filter((e) => e.closed).length;
  const open = d.events.length - closed;
  const label = `יום ${d.name} ${fmtDay(d.day)}${d.events.length ? `: הרצאות סגורות ${closed}, מועדים בלי מרצה ${open}` : ""}`;
  const face = (
    <span className="flex flex-col items-center gap-0.5">
      <span className={`grid h-6 w-6 place-items-center rounded-full text-[13px] tabular-nums ${d.isToday ? "bg-board-ink font-bold text-board-today" : d.outside ? "text-board-muted" : "text-board-ink"}`}>{d.num}</span>
      <span className="flex h-1.5 gap-0.5" aria-hidden="true">
        {closed > 0 && <span className="h-1.5 w-1.5 rounded-full bg-hero-mint" />}
        {open > 0 && <span className="h-1.5 w-1.5 rounded-full border-[1.5px] border-hero-honey" />}
      </span>
    </span>
  );
  if (!d.events.length) return <li className="py-0.5" aria-label={label}>{face}</li>;
  return (
    <li>
      <DayPopover
        d={d}
        lecturerOf={lecturerOf}
        trigger={<button type="button" aria-label={label} className="w-full rounded-md py-0.5 transition-colors hover:bg-board-ink/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{face}</button>}
      />
    </li>
  );
}