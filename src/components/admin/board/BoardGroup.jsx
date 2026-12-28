import { Maximize2, Minimize2 } from "lucide-react";
import BoardLane from "./BoardLane";

// עמודה אחת לכל קטגוריה: כותרת בגוון רך, ומתחתיה שני השלבים שלה.
// ״הרחבה״ (או בחירה בסינון) פותחת קטגוריה אחת ברוחב מלא, והשלבים שלה זה לצד זה.
export default function BoardGroup({ group, wide, onWide, byStatus, expanded, onToggleLane, ...lane }) {
  const Icon = group.icon;
  const count = (l) => byStatus[l.status]?.length || 0;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + count(l), 0);
  return (
    <section aria-labelledby={`board-group-${group.key}`} className={`board-col min-w-0 overflow-hidden rounded-xl border border-board-line bg-card shadow-[0_1px_3px_rgba(36,50,74,.10)] ${wide ? "board-col-wide" : ""}`}>
      <header className={`flex items-center gap-2.5 px-4 py-2.5 ${group.tone.head}`}>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${group.tone.fill}`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
        </span>
        <h2 id={`board-group-${group.key}`} className="min-w-0 flex-1 truncate text-[19px] font-bold leading-tight text-board-ink">{group.title}</h2>
        <span className="shrink-0 text-[13px] text-board-ink">
          <span className="text-[15px] font-bold tabular-nums text-board-ink">{active}</span> פעילות
        </span>
        <button
          type="button"
          onClick={onWide}
          aria-expanded={wide}
          aria-label={wide ? "חזרה לכל הקטגוריות" : `הרחבה: ${group.title}`}
          title={wide ? "חזרה לכל הקטגוריות" : "הרחבה"}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-board-muted transition-colors hover:bg-card hover:text-board-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {wide ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}
        </button>
      </header>
      <div className="board-lanes">
        {group.lanes.map((l) => (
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
