import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminMonthAssignments } from "@/lib/month-fns";
import { fmtDay, monthOf, tasksOf, weekOf } from "@/lib/board-overview";
import BoardPopover from "./BoardPopover";

const CARD = "flex min-w-0 flex-col rounded-xl border border-board-line bg-card px-4 py-3 shadow-[0_1px_3px_rgba(36,50,74,.10)]";
const TITLE = "text-[16px] font-bold leading-tight text-board-ink";
const LINK = "shrink-0 rounded-sm text-[13px] font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const ROW = "transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
const nameOf = (o) => o.org || o.contact || "פנייה";

// ראש הלוח: משימות פתוחות · השבוע · החודש. נספר מכל הפניות בלוח, בלי קשר לסינון.
export default function BoardOverview({ opps, lecturerOf, onAllTasks }) {
  return (
    <div className="board-overview">
      <TasksCard opps={opps} onAll={onAllTasks} />
      <WeekCard opps={opps} lecturerOf={lecturerOf} />
      <MonthCard opps={opps} />
    </div>
  );
}

const TASKS = 3;
function TasksCard({ opps, onAll }) {
  const tasks = tasksOf(opps);
  return (
    <section aria-labelledby="board-tasks" className={`${CARD} board-tasks`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="board-tasks" className={TITLE}>משימות פתוחות</h2>
        {tasks.length > TASKS && <button type="button" onClick={onAll} className={LINK}>לכל ה־{tasks.length}</button>}
      </div>
      {tasks.length ? (
        <ul className="-mx-1.5 mt-1.5 flex flex-1 flex-col justify-around">
          {tasks.slice(0, TASKS).map(({ o, action, risk }) => (
            <li key={o.id}>
              <Link to="/inquiries/$id" params={{ id: o.id }} className={`${ROW} block rounded-md px-1.5 py-1`}>
                <span className={`block truncate text-[14px] font-semibold leading-snug ${risk ? "text-signal-risk" : "text-board-ink"}`}>{action}</span>
                <span className="block truncate text-[13px] leading-snug text-board-muted">{nameOf(o)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="grid flex-1 place-items-center py-4 text-[13.5px] text-board-muted">אין משימות פתוחות</p>
      )}
    </section>
  );
}

function WeekCard({ opps, lecturerOf }) {
  return (
    <section aria-labelledby="board-week" className={`${CARD} board-week`}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="board-week" className={TITLE}>השבוע ב־Restory</h2>
        <Link to="/lectures" className={LINK}>ללוח ההרצאות</Link>
      </div>
      <ol className="board-days mt-1.5 flex-1">
        {weekOf(opps).map((d) => <Day key={d.day} d={d} lecturerOf={lecturerOf} />)}
      </ol>
    </section>
  );
}

const PER_DAY = 2;
function Day({ d, lecturerOf }) {
  const more = d.events.length - PER_DAY;
  return (
    <li className={`board-day min-w-0 rounded-lg px-2 py-1.5 ${d.isToday ? "bg-accent" : ""} ${d.events.length ? "" : "board-day-empty"}`}>
      <span className="block whitespace-nowrap text-[13px] leading-snug text-board-muted" aria-label={`יום ${d.name} ${fmtDay(d.day)}${d.isToday ? ", היום" : ""}`}>
        {d.isToday ? <b className="text-accent-foreground">היום</b> : d.letter} <b className="text-[14.5px] tabular-nums text-board-ink">{d.num}</b>
      </span>
      <span className="board-events">
        {d.events.slice(0, PER_DAY).map((e) => <WeekEvent key={e.o.id} e={e} lecturerOf={lecturerOf} />)}
        {more > 0 && (
          <BoardPopover
            title={`יום ${d.name} · ${fmtDay(d.day)}`}
            headClass="bg-secondary text-board-ink"
            align="center"
            trigger={<button type="button" className={`${LINK} min-h-6 text-start`}>עוד {more}</button>}
          >
            {d.events.map((e) => <div key={e.o.id} className="p-1.5"><WeekEvent e={e} lecturerOf={lecturerOf} /></div>)}
          </BoardPopover>
        )}
      </span>
    </li>
  );
}

// הרצאה סגורה: קו ירוק מלא והשעה. מועד מבוקש בלי מרצה: קו כתום מקווקו והמילים ״אין מרצה״ — לא רק צבע.
function WeekEvent({ e: { o, closed }, lecturerOf }) {
  const who = closed ? lecturerOf(o.lecturer)?.name || "מרצה" : "מועד מבוקש, עוד אין מרצה";
  return (
    <Link
      to="/inquiries/$id"
      params={{ id: o.id }}
      title={[nameOf(o), o.time, who].filter(Boolean).join(" · ")}
      className={`${ROW} block min-w-0 border-s-[3px] ps-2 text-[13px] leading-snug ${closed ? "border-solid border-board-ops" : "border-dashed border-board-match-fill"}`}
    >
      <span className={`block truncate font-bold tabular-nums ${closed ? "text-board-ink" : "text-board-match"}`}>{closed ? o.time || "בלי שעה" : "אין מרצה"}</span>
      <span className="block truncate text-board-ink">{nameOf(o)}</span>
    </Link>
  );
}

function MonthCard({ opps }) {
  const load = useServerFn(adminMonthAssignments);
  // נטען מחדש כשמספר השיבוצים בלוח משתנה.
  const stamp = opps.filter((o) => o.lecturer).length;
  const { data } = useQuery({ queryKey: ["board-month-assignments", stamp], queryFn: () => load(), placeholderData: (prev) => prev });
  const m = monthOf(opps, Array.isArray(data) ? data : null);
  const items = [
    { label: "פניות חדשות", value: m.created },
    { label: "שיבוצים", value: m.assigned },
    { label: "הרצאות", value: m.lectures, note: m.held ? `${m.held} התקיימו` : "" },
  ];
  return (
    <section aria-labelledby="board-month" className={`${CARD} board-month`}>
      <h2 id="board-month" className={TITLE}>החודש ב־Restory</h2>
      <dl className="mt-1.5 flex flex-1 flex-col justify-around">
        {items.map((i) => (
          <div key={i.label} className="flex items-baseline gap-2.5 py-1">
            <dd className="order-1 min-w-7 text-[22px] font-bold leading-tight tabular-nums text-board-ink">{i.value ?? "–"}</dd>
            <dt className="order-2 text-[14px] font-semibold text-board-ink">{i.label}</dt>
            {i.note && <dd className="order-3 ms-auto truncate text-[13px] text-board-muted">{i.note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}
