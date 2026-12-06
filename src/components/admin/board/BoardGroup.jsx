import BoardLane from "./BoardLane";

// קבוצה בלוח (למשל ״מכירה ובירור״) — כותרת עם מונה פעילות ושני תתי־שלבים זה לצד זה.
export default function BoardGroup({ group, byStatus, isUrgent, onOpen }) {
  const Icon = group.icon;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className="board-group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#d5e1df] bg-muted/40 shadow-[0_2px_8px_rgba(30,75,72,.05)]">
      <header className="relative flex flex-col items-center gap-1 border-b border-[#e3ecea] bg-[#F4F8F7] px-14 pb-2.5 text-center">
        <span className={`board-badge ${group.iconTone}`}>
          <Icon className="board-badge-icon" />
        </span>
        <div className="min-w-0 max-w-full">
          <h2 className="text-[15px] font-bold leading-tight tracking-[-.01em] text-foreground">{group.title}</h2>
          <p className="truncate text-[12px] text-[#6B7C7C]">{group.subtitle}</p>
        </div>
        <span className="absolute left-3 top-1/2 inline-flex h-6 min-w-[24px] -translate-y-1/2 items-center justify-center rounded-full border border-[#d5e1df] bg-white px-2 text-[12px] font-bold tabular-nums leading-none text-[#00707A]">{active}</span>
      </header>
      <div className="grid flex-1 grid-cols-2 gap-2.5 p-2.5">
        {group.lanes.map((lane) => (
          <BoardLane key={lane.status} lane={lane} items={byStatus[lane.status] || []} isUrgent={isUrgent} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}