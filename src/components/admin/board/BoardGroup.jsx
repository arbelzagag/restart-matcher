import BoardLane from "./BoardLane";

// רצועה ברוחב מלא — כותרת אנכית ממורכזת (אייקון, שם, תיאור), ושתי תתי־קטגוריות ברוחב שווה.
export default function BoardGroup({ group, byStatus, nameOf, onOpen }) {
  const Icon = group.icon;
  const active = group.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0);
  return (
    <section className="overflow-hidden rounded-xl border border-board-line bg-card">
      <header className={`relative flex flex-col items-center px-4 py-2.5 text-center ${group.tone.head}`}>
        <Icon className={`h-4 w-4 ${group.tone.name}`} strokeWidth={1.75} />
        <h2 className={`mt-1 text-[15px] font-bold leading-tight ${group.tone.name}`}>{group.title}</h2>
        <p className="text-[12.5px] text-board-muted">{group.subtitle}</p>
        <span className="absolute end-4 top-1/2 -translate-y-1/2 text-[12.5px] text-board-muted">
          <span className="font-bold text-board-ink">{active}</span> פעילות
        </span>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {group.lanes.map((lane, i) => (
          <BoardLane key={lane.status} lane={lane} first={i === 0} items={byStatus[lane.status] || []} tone={group.tone} nameOf={nameOf} onOpen={onOpen} />
        ))}
      </div>
    </section>
  );
}