import BoardLane from "./BoardLane";

// קבוצה בלוח (למשל ״מכירה ובירור״) — כותרת עם מונה פעילות ושני תתי־שלבים זה לצד זה.
export default function BoardGroup({ group, byStatus, isUrgent, onOpen }) {
  const Icon = group.icon;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-muted/40">
      <header className={`relative flex items-center justify-center gap-3 border-b px-14 py-3 lg:justify-start lg:px-4 ${group.head}`}>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${group.iconTone}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 lg:flex-1">
          <h2 className="text-[16px] font-bold leading-tight text-foreground">{group.title}</h2>
          <p className="truncate text-[12px] text-muted-foreground">{group.subtitle}</p>
        </div>
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[22px] font-bold leading-none text-foreground lg:static lg:translate-y-0">{active}</span>
      </header>
      <div className="grid flex-1 grid-cols-2 gap-2.5 p-2.5">
        {group.lanes.map((lane) => (
          <BoardLane key={lane.status} lane={lane} items={byStatus[lane.status] || []} isUrgent={isUrgent} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}