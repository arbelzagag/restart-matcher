// מוני תשובות הזמינות — ארבע קבוצות קומפקטיות: נשלחו, אישרו, סירבו, ממתינים.
// צבע המספר מבטא משמעות: ירוק = אישרו, אדום = סירבו, ענבר = ממתינים. אפס נשאר אפור ואינו מושך את העין.
const TONE = {
  positive: "text-emerald-700",
  negative: "text-red-700",
  waiting: "text-amber-700",
};

export default function CardCounters({ counters }) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-1 rounded-md bg-secondary/50 px-1 py-1.5">
      {counters.map((c) => {
        const zero = !Number(c.value);
        return (
          <div key={c.label} className="flex min-w-0 flex-col items-center gap-0.5">
            <span
              className={`text-[14px] font-semibold leading-none tabular-nums ${
                zero ? "text-board-muted/60" : TONE[c.tone] || "text-board-ink"
              }`}
            >
              {c.value}
            </span>
            <span className="text-[11.5px] leading-none text-board-muted">{c.label}</span>
          </div>
        );
      })}
    </div>
  );
}