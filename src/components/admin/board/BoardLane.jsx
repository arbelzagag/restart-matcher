import BoardCard from "./BoardCard";

// תת־שלב בתוך קבוצה: כותרת קטנה, מונה, ורשימת כרטיסים עם גלילה פנימית.
export default function BoardLane({ lane, items, isUrgent, onOpen }) {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="mb-2 flex items-center justify-center gap-2 px-1">
        <span className="text-[13px] font-bold text-foreground">{lane.label}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11.5px] font-bold ${lane.history ? "bg-muted text-muted-foreground" : "bg-card text-foreground ring-1 ring-border"}`}>
          {items.length}
        </span>
      </div>
      <div className="flex max-h-[calc(100vh-330px)] min-h-[120px] flex-col gap-2 overflow-y-auto pb-1 pe-0.5">
        {items.map((o) => (
          <BoardCard key={o.id} o={o} urgent={isUrgent(o)} history={lane.history} onOpen={() => onOpen(o)} />
        ))}
        {!items.length && (
          <div className="rounded-xl border border-dashed border-border py-6 text-center text-[12.5px] text-muted-foreground">אין פניות</div>
        )}
      </div>
    </div>
  );
}