import { ChevronDown } from "lucide-react";
import BoardLane from "./BoardLane";

// רצועה ברוחב מלא לכל קטגוריה: כותרת בגוון רך, ומתחתיה שני השלבים זה לצד זה.
// הכותרת: אייקון, שם וחץ, ומתחת הכמות. לחיצה מקפלת את הרצועה, ואז רואים בכותרת את הכמות בכל שלב.
export default function BoardGroup({ group, open, onToggle, byStatus, expanded, onToggleLane, ...lane }) {
  const Icon = group.icon;
  const count = (l) => byStatus[l.status]?.length || 0;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + count(l), 0);
  const bodyId = `board-group-${group.key}`;
  return (
    <section className="min-w-0 overflow-hidden board-float rounded-[14px] bg-card">
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={bodyId}
          className={`flex min-h-[64px] w-full flex-col items-center justify-center gap-0.5 px-5 py-2.5 transition-[filter] hover:brightness-[.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 ${group.tone.head}`}
        >
          <span className="flex min-w-0 max-w-full items-center gap-2.5">
            <span aria-hidden="true" className={`board-pop grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full ${group.tone.fill}`}><Icon className="h-4 w-4" strokeWidth={2} /></span>
            <span className="truncate text-[18px] font-bold leading-tight text-board-ink">{group.title}</span>
            <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-board-ink transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
          </span>
          <span className="flex flex-wrap justify-center gap-x-4 text-[13px] font-normal text-board-ink/80">
            {open ? <span><span className="tabular-nums">{active}</span> פעילות</span> : group.lanes.map((l) => <span key={l.status}>{l.label} <b className="font-semibold tabular-nums">{count(l)}</b></span>)}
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
