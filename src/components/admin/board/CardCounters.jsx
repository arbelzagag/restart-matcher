// מוני תשובות הזמינות — ארבע קבוצות קומפקטיות: נשלחו, אישרו, סירבו, ממתינים.
// צבע המספר לפי השפה הסמנטית המשותפת: ירוק = אישרו, אפור = לא זמינים, משני ניטרלי = ממתינים. אפס נשאר אפור בהיר.
const TONE = {
  positive: "text-signal-ok",
  negative: "text-board-muted",
  waiting: "text-signal-wait",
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