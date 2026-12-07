import BoardCard from "./BoardCard";

// תת־קטגוריה: כותרת קומפקטית ומונה, וגריד כרטיסים שמתפרס לרוחב — בלי גלילה פנימית.
export default function BoardLane({ lane, items, nameOf, onOpen }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center gap-2 px-0.5">
        <span className="text-[13px] font-bold text-foreground">{lane.label}</span>
        <span className={`rounded-full px-1.5 py-px text-[11px] font-bold ${lane.history ? "bg-muted text-muted-foreground" : "bg-card text-foreground ring-1 ring-border"}`}>
          {items.length}
        </span>
        {lane.hint && <span className="text-[11.5px] text-muted-foreground">{lane.hint}</span>}
      </div>
      {items.length ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-2">
          {items.map((o) => (
            <BoardCard key={o.id} o={o} history={lane.history} nameOf={nameOf} onOpen={() => onOpen(o)} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border py-3 text-center text-[12px] text-muted-foreground">אין פניות</div>
      )}
    </div>
  );
}