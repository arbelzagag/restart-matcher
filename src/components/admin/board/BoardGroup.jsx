import BoardLane from "./BoardLane";

// רצועה ברוחב מלא — כותרת ממורכזת עם מונה פעילות, ושתי תתי־קטגוריות באותה משפחת צבע זו לצד זו.
export default function BoardGroup({ group, byStatus, nameOf, onOpen }) {
  const Icon = group.icon;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className={`overflow-hidden rounded-xl border bg-card ${group.tone.border}`}>
      <header className={`flex flex-col items-center gap-0.5 border-b px-3 py-2 text-center ${group.tone.head}`}>
        <div className="flex items-center gap-2">
          <Icon className={`h-4 w-4 ${group.tone.name}`} />
          <h2 className={`text-[15px] font-bold ${group.tone.name}`}>{group.title}</h2>
          <span className="rounded-full bg-card px-2 py-px text-[11.5px] font-bold text-foreground">{active} פעילות</span>
        </div>
        <span className="text-[12px] text-muted-foreground">{group.subtitle}</span>
      </header>
      <div className={`grid gap-3 p-2.5 lg:grid-cols-2 ${group.tone.body}`}>
        {group.lanes.map((lane) => (
          <BoardLane key={lane.status} lane={lane} items={byStatus[lane.status] || []} tone={group.tone} nameOf={nameOf} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}