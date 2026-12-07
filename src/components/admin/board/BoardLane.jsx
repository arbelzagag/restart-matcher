import BoardCard from "./BoardCard";
import CompletedRangeToggle from "./CompletedRangeToggle";

// תת־קטגוריה מוכללת: כותרת משנית וקלה, כרטיס אחד בשורה וגלילה פנימית מעבר לכשלושה.
export default function BoardLane({ lane, items, tone, nameOf, onOpen, range, onRangeChange }) {
  return (
    <div className="flex min-w-0 flex-col rounded-lg bg-board-page/70 p-2">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-1 pb-2">
        <span className={`text-[12.5px] font-semibold ${tone.name}`}>{lane.label}</span>
        <span className="rounded-full bg-card px-1.5 py-0.5 text-[11.5px] font-bold text-board-muted">{items.length}</span>
        {lane.history && <CompletedRangeToggle value={range} onChange={onRangeChange} />}
      </div>
      {items.length ? (
        <div data-board-lane={lane.status} className="flex max-h-[330px] flex-col gap-2 overflow-y-auto">
          {items.map((o) => (
            <BoardCard key={o.id} o={o} history={lane.history} nameOf={nameOf} nameTone={tone.name} onOpen={() => onOpen(o)} />
          ))}
        </div>
      ) : (
        <div className="px-3 py-4 text-center text-[12.5px] text-board-muted">אין פניות בשלב זה</div>
      )}
    </div>
  );
}