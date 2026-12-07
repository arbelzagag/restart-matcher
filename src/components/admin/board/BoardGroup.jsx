import { ChevronUp } from "lucide-react";
import BoardLane from "./BoardLane";

// רצועה ברוחב מלא — כותרת ממורכזת (אייקון, שם, מונה) הניתנת לכיווץ, ושתי תתי־קטגוריות ברוחב שווה.
export default function BoardGroup({ group, open, onToggle, byStatus, nameOf, onOpen }) {
  const Icon = group.icon;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className="overflow-hidden rounded-xl border border-board-line bg-card">
      <header className={`relative flex flex-col items-center px-4 py-2.5 text-center ${group.tone.head}`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`board-group-${group.key}`}
          aria-label={`${open ? "כיווץ" : "הרחבה"} ${group.title}`}
          className="absolute inset-0 z-10 transition-colors hover:bg-board-ink/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
        />
        <ChevronUp
          className={`absolute start-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-board-muted transition-transform duration-200 ${open ? "" : "rotate-180"}`}
        />
        <Icon className={`h-4 w-4 ${group.tone.name}`} strokeWidth={1.75} />
        <h2 className={`mt-1 text-[15px] font-bold leading-tight ${group.tone.name}`}>{group.title}</h2>
        <span className="absolute end-4 top-1/2 -translate-y-1/2 text-[12.5px] text-board-muted">
          <span className="font-bold text-board-ink">{active}</span> פעילות
        </span>
      </header>
      <div id={`board-group-${group.key}`} className="grid grid-cols-1 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {group.lanes.map((lane, i) => (
          <BoardLane
            key={lane.status}
            lane={lane}
            first={i === 0}
            open={open}
            items={byStatus[lane.status] || []}
            tone={group.tone}
            nameOf={nameOf}
            onOpen={onOpen}
          />
        ))}
      </div>
    </section>
  );
}