import { ChevronDown } from "lucide-react";
import BoardLane from "./BoardLane";

// רצועה ברוחב מלא לכל קטגוריה: כותרת בגוון רך, ומתחתיה שני השלבים זה לצד זה.
// לחיצה על הכותרת מקפלת את הרצועה לשורה אחת, עם הכמות בכל שלב.
export default function BoardGroup({ group, open, onToggle, byStatus, expanded, onToggleLane, ...lane }) {
  const Icon = group.icon;
  const count = (l) => byStatus[l.status]?.length || 0;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + count(l), 0);
  const bodyId = `board-group-${group.key}`;
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-board-line bg-card shadow-[0_1px_3px_rgba(36,50,74,.10)]">
      <h2 className={`border-t-[3px] ${group.tone.top}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={bodyId}
          className={`board-head w-full px-4 py-2.5 transition-[filter] hover:brightness-[.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${group.tone.head}`}
        >
          <span className="text-start text-[13px] font-normal text-board-ink">
            <b className="text-[15px] tabular-nums">{active}</b> פעילות
          </span>
          <span className="flex min-w-0 flex-col items-center gap-0.5">
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${group.tone.fill}`}><Icon className="h-[18px] w-[18px]" strokeWidth={2.1} /></span>
              <span className="truncate text-[21px] font-bold leading-tight text-board-ink">{group.title}</span>
            </span>
            {!open && (
              <span className="hidden gap-4 text-[13px] font-normal text-board-ink md:flex">
                {group.lanes.map((l) => <span key={l.status}>{l.label} <b className="tabular-nums">{count(l)}</b></span>)}
              </span>
            )}
          </span>
          <ChevronDown aria-hidden="true" className={`h-4 w-4 justify-self-end text-board-ink transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div id={bodyId} hidden={!open} className="board-lanes">
        {open && group.lanes.map((l) => (
          <BoardLane
            key={l.status}
            lane={l}
            items={byStatus[l.status] || []}
            tone={group.tone}
            expanded={!!expanded[l.status]}
            onToggle={() => onToggleLane(l.status)}
            {...lane}
          />
        ))}
      </div>
    </section>
  );
}
