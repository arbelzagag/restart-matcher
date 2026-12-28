import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminMonthAssignments } from "@/lib/month-fns";
import { monthOf, tasksOf } from "@/lib/board-overview";
import CalendarCard from "./CalendarCard";
import { CARD, TITLE, LINK, ROW, nameOf } from "./overview-styles";

// ראש הלוח: משימות פתוחות · השבוע · החודש. נספר מכל הפניות בלוח, בלי קשר לסינון.
export default function BoardOverview({ opps, lecturerOf, onAllTasks }) {
  return (
    <div className="board-overview">
      <TasksCard opps={opps} onAll={onAllTasks} />
      <CalendarCard opps={opps} lecturerOf={lecturerOf} />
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
        {tasks.length > TASKS && <button type="button" onClick={onAll} className={LINK}>לכל {tasks.length} המשימות</button>}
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
      <h2 id="board-month" className={TITLE}>החודש בRestory</h2>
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