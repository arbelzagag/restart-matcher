import { ChevronDown } from "lucide-react";
import BoardLane from "./BoardLane";

// קבוצה בלוח (למשל ״מכירה ובירור״) — כותרת צבעונית עם אייקון צף, מונה פעילות ותתי־שלבים מתקפלים.
export default function BoardGroup({ group, byStatus, isUrgent, onOpen, view }) {
  const Icon = group.icon;
  const open = view.isOpen(group.key);
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className="board-group relative flex min-w-0 flex-col rounded-2xl border border-border bg-muted/40">
      <span className={`board-badge ${group.iconTone}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <button
        type="button"
        onClick={() => view.toggle(group.key)}
        aria-expanded={open}
        className={`relative flex w-full flex-col items-center px-12 pb-2 pt-[22px] text-center ${open ? "rounded-t-2xl border-b" : "rounded-2xl"} ${group.head}`}
      >
        <ChevronDown className={`absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-transform ${open ? "" : "rotate-90"}`} />
        <h2 className="text-[15px] font-bold leading-tight text-foreground">{group.title}</h2>
        <p className="max-w-full truncate text-[12px] leading-snug text-muted-foreground">{group.subtitle}</p>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[20px] font-bold leading-none tabular-nums text-foreground">{active}</span>
      </button>
      {open && (
        <div className="grid grid-cols-2 items-start gap-2.5 p-2">
          {group.lanes.map((lane) => (
            <BoardLane
              key={lane.status}
              lane={lane}
              items={byStatus[lane.status] || []}
              isUrgent={isUrgent}
              onOpen={onOpen}
              open={view.isOpen(`lane:${lane.status}`)}
              onToggle={() => view.toggle(`lane:${lane.status}`)}
            />
          ))}
        </div>
      )}
    </section>
  );
}