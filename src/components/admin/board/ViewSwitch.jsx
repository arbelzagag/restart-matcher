const VIEWS = [{ key: "week", label: "שבוע" }, { key: "month", label: "חודש" }];

// מתג שבוע / חודש בפתיח הלוח.
export default function ViewSwitch({ view, setView }) {
  return (
    <div role="tablist" aria-label="תצוגה" className="col-start-1 row-start-1 flex justify-self-start rounded-full bg-secondary p-0.5">
      {VIEWS.map((v) => (
        <button
          key={v.key}
          type="button"
          role="tab"
          aria-selected={view === v.key}
          onClick={() => setView(v.key)}
          className={`h-6 rounded-full px-3 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${view === v.key ? "bg-card text-board-ink shadow-sm" : "text-board-ink/80 hover:text-board-ink"}`}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}
