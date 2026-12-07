import BoardCard from "./BoardCard";

// תת־קטגוריה: כותרת ממורכזת עם קו דק בצבע הקטגוריה, ורשימה אנכית — כרטיס אחד בשורה, גלילה פנימית מעבר לכשלושה.
export default function BoardLane({ lane, first, items, tone, nameOf, onOpen }) {
  return (
    <div className={`min-w-0 ${first ? "" : "border-t border-board-line md:border-s md:border-t-0"}`}>
      <div className={`flex items-baseline justify-center gap-2 border-b bg-card px-3 py-2 ${tone.rule}`}>
        <span className="text-[14px] font-bold text-board-ink">{lane.label}</span>
        <span className="text-[12.5px] font-semibold text-board-muted">{items.length}</span>
        {lane.hint && <span className="text-[12px] text-board-muted">· {lane.hint}</span>}
      </div>
      {items.length ? (
        <div className="flex max-h-[330px] flex-col gap-2 overflow-y-auto p-2.5">
          {items.map((o) => (
            <BoardCard key={o.id} o={o} history={lane.history} nameOf={nameOf} nameTone={tone.name} onOpen={() => onOpen(o)} />
          ))}
        </div>
      ) : (
        <div className="px-3 py-4 text-center text-[13px] text-board-muted">אין פניות</div>
      )}
    </div>
  );
}