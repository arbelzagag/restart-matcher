import BoardCard from "./BoardCard";

// תת־קטגוריה: כותרת ממורכזת באותה משפחת צבע, וגריד כרטיסים שמתפרס לרוחב — בלי גלילה פנימית.
export default function BoardLane({ lane, items, tone, nameOf, onOpen }) {
  return (
    <div className="min-w-0">
      <div className={`mb-2 flex items-center justify-center gap-2 rounded-md py-1 ${tone.lane}`}>
        <span className="text-[13px] font-bold">{lane.label}</span>
        <span className="rounded-full bg-card px-1.5 py-px text-[11px] font-bold text-foreground">{items.length}</span>
        {lane.hint && <span className="text-[11.5px] opacity-75">{lane.hint}</span>}
      </div>
      {items.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] items-start gap-2">
          {items.map((o) => (
            <BoardCard key={o.id} o={o} history={lane.history} nameOf={nameOf} nameTone={tone.name} onOpen={() => onOpen(o)} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border py-3 text-center text-[12px] text-muted-foreground">אין פניות</div>
      )}
    </div>
  );
}