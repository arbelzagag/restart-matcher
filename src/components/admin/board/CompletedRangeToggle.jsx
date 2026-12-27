const RANGES = [30, 60, 90, 0]; // 0 = הכל

// בקרת טווח ימים קומפקטית לכותרת ״התקיימו לאחרונה״ — ברירת המחדל 30 יום.
export default function CompletedRangeToggle({ value, onChange }) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-full border border-board-line bg-card p-0.5" role="group" aria-label="טווח ימים">
      <span className="ps-1.5 pe-0.5 text-[11px] font-semibold text-board-muted">ימים</span>
      {RANGES.map((days) => (
        <button
          key={days}
          type="button"
          onClick={() => onChange(days)}
          aria-pressed={value === days}
          aria-label={days ? `${days} הימים האחרונים` : "כל ההרצאות שעוד לא הושלמו"}
          className={`h-6 min-w-[26px] rounded-full px-1.5 text-[11.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
            value === days ? "bg-board-ops text-white" : "text-board-muted hover:bg-board-ops-soft hover:text-board-ops"
          }`}
        >
          {days || "הכל"}
        </button>
      ))}
    </div>
  );
}