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
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={bodyId}
          className={`flex w-full items-center gap-2.5 px-4 py-2 text-start transition-[filter] hover:brightness-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${group.tone.head}`}
        >
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${group.tone.fill}`}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="min-w-0 truncate text-[19px] font-bold leading-tight text-board-ink">{group.title}</span>
          <span className="shrink-0 text-[13px] font-normal text-board-ink">
            <b className="text-[15px] tabular-nums">{active}</b> פעילות
          </span>
          <span className="ms-auto flex shrink-0 items-center gap-5">
            {!open && group.lanes.map((l) => (
              <span key={l.status} className="hidden text-[13.5px] font-normal text-board-ink md:inline">
                {l.label} <b className="tabular-nums">{count(l)}</b>
              </span>
            ))}
            <ChevronDown aria-hidden="true" className={`h-4 w-4 text-board-ink transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </span>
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
