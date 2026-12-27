import { ChevronDown, ChevronUp } from "lucide-react";
import BoardLane from "./BoardLane";

// רצועה ברוחב מלא — כותרת צבעונית חיה, ותתי־קטגוריות מוכללות ומופרדות בתוך הרצועה.
// במצב מכווץ הרצועה הופכת לשורת סיכום קומפקטית.
export default function BoardGroup({ group, open, onToggle, byStatus, nameOf, lecturerOf, onOpen, range, onRangeChange, olderUnpaid, filtering }) {
  const Icon = group.icon;
  const laneCount = (lane) => byStatus[lane.status]?.length || 0;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + laneCount(l), 0);

  if (!open) {
    return (
      <section className="relative isolate overflow-hidden rounded-xl border border-board-line bg-card shadow-[0_2px_8px_rgba(34,57,72,.06)]">
        {/* הילה רכה בגוון הקטגוריה — רק במצב מכווץ. */}
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 ${group.tone.halo}`} />
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={false}
          aria-controls={`board-group-${group.key}`}
          className="relative flex w-full flex-col items-center gap-1 px-4 pb-2.5 pt-2 text-center transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 md:min-h-[112px] md:justify-center"
        >
          {/* סימן מים: האייקון הקיים של הקטגוריה, מוגדל ושקוף, בצד שמאל — במקום האייקון הקטן. */}
          <Icon
            aria-hidden="true"
            className={`pointer-events-none absolute end-1 top-1/2 h-[110px] w-[110px] -translate-y-1/2 opacity-10 ${group.tone.name}`}
            strokeWidth={1.25}
          />
          <ChevronDown className="absolute start-3.5 top-3.5 h-4 w-4 text-board-muted" />
          <span className={`text-[20px] font-bold leading-tight tracking-tight ${group.tone.name}`}>{group.title}</span>
          <span className="text-[12.5px] text-board-muted">
            <span className="text-[14px] font-bold text-board-ink">{active}</span> פניות פעילות
          </span>
          <span className="mt-1 grid w-full max-w-[420px] grid-cols-2 gap-2.5">
            {group.lanes.map((lane) => (
              <span key={lane.status} className={`flex flex-col items-center gap-1 rounded-lg py-2 ${group.tone.laneSoft}`}>
                <span className={`text-[16px] font-semibold leading-tight ${group.tone.name}`}>{lane.label}</span>
                <span className="text-[19px] font-bold leading-none text-board-ink">{laneCount(lane)}</span>
              </span>
            ))}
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
        <h2 className={`mt-1 text-center text-[20px] font-bold leading-tight tracking-tight ${group.tone.name}`}>{group.title}</h2>
        <span className="absolute end-4 top-1/2 -translate-y-1/2 text-[12.5px] text-board-muted">
          <span className="font-bold text-board-ink">{active}</span> פניות פעילות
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
            lecturerOf={lecturerOf}
            onOpen={onOpen}
            range={range}
            onRangeChange={onRangeChange}
            olderUnpaid={olderUnpaid}
            filtering={filtering}
          />
        ))}
      </div>
    </section>
  );
}