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

const HEAD = "text-[13px] font-medium leading-7 text-board-muted";

// פתיח הלוח — שלוש בועות לבנות נפרדות: מה מחכה עכשיו (ראשון, כי שם מתחילים) · השבוע (או החודש והמספרים שלו) · ההרצאה הבאה.
export default function BoardOpening({ opps, lecturerOf, month, tiles }) {
  const [view, setView] = useState("week");
  const next = nextLectureOf(opps);
  const lecturer = next && lecturerOf(next.lecturer);
  const d = next ? daysUntil(next.date) : null;
  return (
    <div className="board-opening">
      <nav aria-label="מחכה לטיפול" className="board-bubble board-float flex min-w-0 flex-col">
        <h2 className={`${HEAD} text-center`}>מחכה לטיפול</h2>
        <div className="my-auto grid grid-cols-3 divide-x divide-x-reverse divide-board-line">
        {tiles.map(({ key, label, value, alert, icon: Icon, onClick }) => (
          <button key={key} type="button" onClick={onClick} className="group flex min-w-0 flex-col items-center gap-1.5 px-1.5 py-1.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40">
            <Icon aria-hidden="true" className="h-[18px] w-[18px] text-primary/70 transition-transform group-hover:-translate-y-0.5 motion-reduce:transform-none" strokeWidth={1.75} />
            <span className={`text-[26px] font-semibold leading-none tabular-nums ${alert ? "text-signal-risk" : "text-board-ink"}`}>{value}</span>
            <span className="text-[13px] leading-tight text-board-ink group-hover:underline">{label}</span>
          </button>
        ))}
        </div>
      </nav>
      <section aria-labelledby="open-week" className="board-bubble board-float min-w-0">
        <div className="board-lane-head gap-3">
          <h2 id="open-week" className={`${HEAD} col-start-2 row-start-1 text-center`}>{view === "week" ? "השבוע" : monthName()}</h2>
          <ViewSwitch view={view} setView={setView} />
          <Link to="/lectures" className={`${LINK} col-start-3 row-start-1 justify-self-end`}>ללוח ההרצאות</Link>
        </div>
        {view === "month" ? (
          <>
            <MonthGrid opps={opps} lecturerOf={lecturerOf} />
            <dl className="mt-3 flex flex-wrap justify-center gap-x-5 text-[13px] text-board-ink">
              {month.map((i) => <div key={i.label} className="flex gap-1"><dd className="font-semibold tabular-nums">{i.value ?? "–"}</dd><dt className="order-1">{i.label}</dt></div>)}
            </dl>
          </>
        ) : (
          <>
            <ol className="mt-3 grid grid-cols-7 items-start">{weekOf(opps).map((x) => <li key={x.day}><Day d={x} lecturerOf={lecturerOf} /></li>)}</ol>
          </>
        )}
      </section>
      <section aria-labelledby="open-next" className="board-bubble board-float flex min-w-0 flex-col items-center text-center">
        <h2 id="open-next" className={HEAD}>ההרצאה הבאה</h2>
        {next ? (
          <>
            <Link to="/inquiries/$id" params={{ id: next.id }} className="mt-auto max-w-full rounded-md px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
              <span className="block text-[19px] font-semibold leading-tight tabular-nums text-board-ink">{d === 0 ? "היום" : d === 1 ? "מחר" : fmtDay(next.date)}{next.time && ` · ${next.time}`}</span>
              <span className="block mt-1 truncate text-[14px] font-medium text-board-ink">{nameOf(next)}</span>
            </Link>
            {lecturer && <LecturerLink lecturerId={next.lecturer} title={`לכרטיס של ${lecturer.name}`} className="mb-auto mt-2 inline-flex items-center gap-2 text-[13px] text-board-muted"><LecturerAvatar lecturer={lecturer} size={24} />{lecturer.name}</LecturerLink>}
          </>
        ) : <p className="my-auto text-[14px] text-board-ink">אין הרצאה מתוכננת</p>}
      </section>
    </div>
  );
}

// נקודה מלאה — הרצאה סגורה; בהירה — מועד מבוקש, עוד בלי מרצה. בלי מקרא: הפירוט בריחוף ובלחיצה על היום.
const Dot = ({ closed }) => <span aria-hidden="true" className={`h-[5px] w-[5px] shrink-0 rounded-full ${closed ? "bg-primary" : "bg-board-ink/20"}`} />;
function Day({ d, lecturerOf }) {
  const closed = d.events.filter((e) => e.closed).length;
  const label = `יום ${d.name} ${fmtDay(d.day)}: הרצאות סגורות ${closed}, מועדים בלי מרצה ${d.events.length - closed}`;
  const open = d.events.length - closed;
  const hint = [closed && `${closed === 1 ? "הרצאה סגורה אחת" : `${closed} הרצאות סגורות`}`, open && `${open === 1 ? "מועד אחד" : `${open} מועדים`} בלי מרצה`].filter(Boolean).join(" · ");
  const face = (
    <span className="flex flex-col items-center gap-1.5">
      <span className="text-[12px] leading-none text-board-muted">{d.letter}</span>
      <span className={`grid h-7 w-7 place-items-center rounded-full text-[14px] tabular-nums ${d.isToday ? "bg-primary/10 font-semibold text-primary" : "font-medium text-board-ink"}`}>{d.num}</span>
      <span className="flex h-1.5 gap-[3px]">{d.events.slice(0, 3).map((e) => <Dot key={e.o.id} closed={e.closed} />)}</span>
    </span>
  );
  if (!d.events.length) return <div role="group" aria-label={label} className="py-0.5">{face}</div>;
  return <DayPopover d={d} lecturerOf={lecturerOf} trigger={<button type="button" aria-label={label} title={hint} className="block w-full rounded-lg py-0.5 transition-colors hover:bg-board-ink/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{face}</button>} />;
}
