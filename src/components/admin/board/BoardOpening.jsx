import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { fmtDay, monthName, nextLectureOf, weekOf } from "@/lib/board-overview";
import { daysUntil } from "@/lib/next-action";
import LecturerLink from "@/components/admin/inquiry/LecturerLink";
import LecturerAvatar from "./LecturerAvatar";
import MonthGrid from "./MonthGrid";
import ViewSwitch from "./ViewSwitch";
import DayPopover from "./DayPopover";
import { LINK, nameOf } from "./overview-styles";

const HEAD = "text-[14px] font-semibold leading-7 text-board-muted";

// פתיח הלוח — שלוש בועות לבנות נפרדות: ההרצאה הבאה · השבוע (או החודש והמספרים שלו) · מה מחכה עכשיו.
export default function BoardOpening({ opps, lecturerOf, month, tiles }) {
  const [view, setView] = useState("week");
  const next = nextLectureOf(opps);
  const lecturer = next && lecturerOf(next.lecturer);
  const d = next ? daysUntil(next.date) : null;
  return (
    <div className="board-opening">
      <section aria-labelledby="open-next" className="board-bubble board-float flex min-w-0 flex-col items-center text-center">
        <h2 id="open-next" className={HEAD}>ההרצאה הבאה</h2>
        {next ? (
          <>
            <Link to="/inquiries/$id" params={{ id: next.id }} className="mt-auto max-w-full rounded-md px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
              <span className="block text-[20px] font-bold leading-tight tabular-nums text-board-ink">{d === 0 ? "היום" : d === 1 ? "מחר" : fmtDay(next.date)}{next.time && ` · ${next.time}`}</span>
              <span className="block truncate text-[15px] font-semibold text-board-ink">{nameOf(next)}</span>
            </Link>
            {lecturer && <LecturerLink lecturerId={next.lecturer} title={`לכרטיס של ${lecturer.name}`} className="mb-auto mt-1.5 inline-flex items-center gap-1.5 text-[13.5px] text-board-ink"><LecturerAvatar lecturer={lecturer} size={24} />{lecturer.name}</LecturerLink>}
          </>
        ) : <p className="my-auto text-[14px] text-board-ink">אין הרצאה מתוכננת</p>}
      </section>
      <section aria-labelledby="open-week" className="board-bubble board-float min-w-0">
        <div className="board-lane-head gap-3">
          <h2 id="open-week" className={`${HEAD} col-start-2 row-start-1 text-center`}>{view === "week" ? "השבוע" : monthName()}</h2>
          <ViewSwitch view={view} setView={setView} />
          <Link to="/lectures" className={`${LINK} col-start-3 row-start-1 justify-self-end`}>ללוח ההרצאות</Link>
        </div>
        {view === "month" ? (
          <>
            <MonthGrid opps={opps} lecturerOf={lecturerOf} />
            <dl className="mt-2 flex flex-wrap justify-center gap-x-5 text-[13.5px] text-board-ink">
              {month.map((i) => <div key={i.label} className="flex gap-1"><dd className="font-bold tabular-nums">{i.value ?? "–"}</dd><dt className="order-1">{i.label}</dt></div>)}
            </dl>
          </>
        ) : (
          <>
            <ol className="mt-1 grid grid-cols-7 items-start">{weekOf(opps).map((x) => <li key={x.day}><Day d={x} lecturerOf={lecturerOf} /></li>)}</ol>
            <p className="board-legend mt-1.5 flex flex-wrap justify-center gap-x-5 text-[13px] text-board-ink">
              <span className="inline-flex items-center gap-1.5"><Dot closed />הרצאה סגורה</span>
              <span className="inline-flex items-center gap-1.5"><Dot />מועד מבוקש, עוד אין מרצה</span>
            </p>
          </>
        )}
      </section>
      <nav aria-label="מחכה לטיפול" className="board-bubble board-float flex min-w-0 flex-col">
        <h2 className={`${HEAD} text-center`}>מחכה לטיפול</h2>
        <div className="my-auto grid grid-cols-3 divide-x divide-x-reverse divide-board-line">
        {tiles.map(({ key, label, value, alert, onClick }) => (
          <button key={key} type="button" onClick={onClick} className="group flex min-w-0 flex-col items-center gap-1 px-1.5 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40">
            <span className={`text-[28px] font-bold leading-none tabular-nums ${alert ? "text-signal-risk" : "text-board-ink"}`}>{value}</span>
            <span className="text-[13.5px] font-semibold leading-tight text-board-ink group-hover:underline">{label}</span>
          </button>
        ))}
        </div>
      </nav>
    </div>
  );
}

const Dot = ({ closed }) => <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${closed ? "bg-primary" : "border-[1.5px] border-board-muted"}`} />;
function Day({ d, lecturerOf }) {
  const closed = d.events.filter((e) => e.closed).length;
  const label = `יום ${d.name} ${fmtDay(d.day)}: הרצאות סגורות ${closed}, מועדים בלי מרצה ${d.events.length - closed}`;
  const face = (
    <span className="flex flex-col items-center gap-1">
      <span className="text-[13px] leading-none text-board-muted">{d.letter}</span>
      <span className={`grid h-7 w-7 place-items-center rounded-full text-[15px] font-bold tabular-nums ${d.isToday ? "bg-board-today text-white" : "text-board-ink"}`}>{d.num}</span>
      <span className="flex h-2 gap-1">{d.events.slice(0, 4).map((e) => <Dot key={e.o.id} closed={e.closed} />)}</span>
    </span>
  );
  if (!d.events.length) return <div role="group" aria-label={label} className="py-0.5">{face}</div>;
  return <DayPopover d={d} lecturerOf={lecturerOf} trigger={<button type="button" aria-label={label} className="block w-full rounded-lg py-0.5 transition-colors hover:bg-board-ink/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{face}</button>} />;
}
