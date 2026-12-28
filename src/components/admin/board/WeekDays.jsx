import { fmtDay, weekOf } from "@/lib/board-overview";
import BoardPopover from "./BoardPopover";
import WeekEvent from "./WeekEvent";
import { LINK } from "./overview-styles";

const PER_DAY = 2;

// תצוגת השבוע: ימים עם הרצאות (והיום), עד שתיים ביום ו״עוד״ לשאר.
export default function WeekDays({ opps, lecturerOf }) {
  return (
    <ol className="board-days mt-2 flex-1">
      {weekOf(opps).map((d) => <Day key={d.day} d={d} lecturerOf={lecturerOf} />)}
    </ol>
  );
}

function Day({ d, lecturerOf }) {
  const more = d.events.length - PER_DAY;
  return (
    <li className={`board-day min-w-0 rounded-lg px-2 py-1.5 ${d.isToday ? "bg-accent" : ""} ${d.events.length ? "" : "board-day-empty"}`}>
      <span className="block whitespace-nowrap text-[13px] leading-snug text-board-muted" aria-label={`יום ${d.name} ${fmtDay(d.day)}${d.isToday ? ", היום" : ""}`}>
        {d.isToday ? <b className="text-accent-foreground">היום</b> : d.letter} <b className="text-[14.5px] tabular-nums text-board-ink">{d.num}</b>
      </span>
      <span className="board-events">
        {d.events.slice(0, PER_DAY).map((e) => <WeekEvent key={e.o.id} e={e} lecturerOf={lecturerOf} />)}
        {more > 0 && <DayPopover d={d} lecturerOf={lecturerOf} trigger={<button type="button" className={`${LINK} min-h-6 text-start`}>עוד {more}</button>} />}
      </span>
    </li>
  );
}

export function DayPopover({ d, lecturerOf, trigger }) {
  return (
    <BoardPopover title={`יום ${d.name} · ${fmtDay(d.day)}`} headClass="bg-secondary text-board-ink" align="center" trigger={trigger}>
      {d.events.map((e) => <div key={e.o.id} className="p-1.5"><WeekEvent e={e} lecturerOf={lecturerOf} /></div>)}
    </BoardPopover>
  );
}