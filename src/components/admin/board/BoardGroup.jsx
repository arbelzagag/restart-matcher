import { ChevronDown, ChevronUp } from "lucide-react";
import BoardLane from "./BoardLane";

// רצועה ברוחב מלא — כותרת צבעונית חיה, ותתי־קטגוריות מוכללות ומופרדות בתוך הרצועה.
// במצב מכווץ הרצועה הופכת לשורת סיכום קומפקטית.
export default function BoardGroup({ group, open, onToggle, byStatus, nameOf, onOpen, range, onRangeChange }) {
  const Icon = group.icon;
  const laneCount = (lane) => byStatus[lane.status]?.length || 0;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + laneCount(l), 0);

  if (!open) {
    return (
      <section className="overflow-hidden rounded-xl border border-board-line bg-card">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={false}
          aria-controls={`board-group-${group.key}`}
          className="flex w-full items-center gap-3 px-3.5 py-2 text-start transition-colors hover:bg-board-page/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
        >
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${group.tone.chip}`}>
            <Icon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <span className="flex min-w-0 items-baseline gap-2">
            <span className={`shrink-0 text-[14.5px] font-bold leading-tight ${group.tone.name}`}>{group.title}</span>
            <span className="hidden truncate text-[12px] text-board-muted lg:inline">{group.subtitle}</span>
          </span>
          <span className="ms-auto flex shrink-0 items-center gap-2">
            {group.lanes.map((lane) => (
              <span key={lane.status} className="hidden items-baseline gap-1 text-[11.5px] text-board-muted md:inline-flex">
                {lane.label}
                <span className="font-bold text-board-ink">{laneCount(lane)}</span>
              </span>
            ))}
            <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${group.tone.chip}`}>{active} פעילות</span>
            <ChevronDown className="h-3.5 w-3.5 text-board-muted" />
          </span>
        </button>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-board-line bg-card">
      <header className={`relative flex flex-col items-center bg-gradient-to-b px-4 py-2.5 text-center ${group.tone.grad} to-card`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded
          aria-controls={`board-group-${group.key}`}
          aria-label={`כיווץ ${group.title}`}
          className="absolute inset-0 z-10 transition-colors hover:bg-board-ink/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
        />
        <span className={`flex h-7 w-7 items-center justify-center rounded-full ${group.tone.chip}`}>
          <Icon className="h-3.5 w-3.5" strokeWidth={2} />
        </span>
        <h2 className={`mt-1 text-[15.5px] font-bold leading-tight tracking-tight ${group.tone.name}`}>{group.title}</h2>
        <span className="absolute end-4 top-1/2 -translate-y-1/2 text-[12.5px] text-board-muted">
          <span className="font-bold text-board-ink">{active}</span> פעילות
        </span>
        <ChevronUp className="absolute start-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-board-muted" />
        <span className={`absolute inset-x-0 bottom-0 h-[2px] ${group.tone.bar} opacity-60`} />
      </header>
      <div id={`board-group-${group.key}`} className="grid grid-cols-1 gap-2 px-2.5 pb-2.5 pt-2.5 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {group.lanes.map((lane) => (
          <BoardLane
            key={lane.status}
            lane={lane}
            items={byStatus[lane.status] || []}
            tone={group.tone}
            nameOf={nameOf}
            onOpen={onOpen}
            range={range}
            onRangeChange={onRangeChange}
          />
        ))}
      </div>
    </section>
  );
}