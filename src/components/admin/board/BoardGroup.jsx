import BoardLane from "./BoardLane";

// רצועה ברוחב מלא (למשל ״מכירה ובירור״) — כותרת נמוכה עם מונה פעילות, ושתי תתי־קטגוריות זו לצד זו.
export default function BoardGroup({ group, byStatus, nameOf, onOpen }) {
  const Icon = group.icon;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-muted/40">
      <header className={`flex items-center gap-2.5 border-b px-3 py-2 ${group.head}`}>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-sm ${group.iconTone}`}>
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-[15px] font-bold text-foreground">{group.title}</h2>
        <span className="truncate text-[12px] text-muted-foreground">{group.subtitle}</span>
        <span className="ms-auto text-[13px] font-bold text-foreground">{active} פעילות</span>
      </header>
      <div className="grid gap-3 p-2.5 lg:grid-cols-2">
        {group.lanes.map((lane) => (
          <BoardLane key={lane.status} lane={lane} items={byStatus[lane.status] || []} nameOf={nameOf} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}