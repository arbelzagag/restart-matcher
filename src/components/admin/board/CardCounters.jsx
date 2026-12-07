// מוני תשובות הזמינות — ארבע קבוצות קומפקטיות: נשלחו, אישרו, סירבו, ממתינים.
export default function CardCounters({ counters }) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-1 rounded-md bg-secondary/50 px-1 py-1.5">
      {counters.map((c) => (
        <div key={c.label} className="flex min-w-0 flex-col items-center gap-0.5">
          <span
            className={`text-[14px] font-semibold leading-none tabular-nums ${
              c.tone === "positive" && Number(c.value) > 0 ? "text-emerald-700" : "text-board-ink"
            }`}
          >
            {c.value}
          </span>
          <span className="text-[11.5px] leading-none text-board-muted">{c.label}</span>
        </div>
      ))}
    </div>
  );
}