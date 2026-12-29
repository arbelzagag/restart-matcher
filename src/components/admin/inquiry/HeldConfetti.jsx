// קונפטי חד־פעמי מעל כרטיס ההרצאה, ברגע שמסמנים «התקיימה». קישוט בלבד: מוסתר מקורא מסך ולא חוסם לחיצות.
const COLORS = ["bg-board-ops", "bg-board-match", "bg-primary", "bg-[#f2c14e]", "bg-board-sales"];
const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: `${2 + ((i * 37) % 96)}%`, delay: `${((i * 7) % 12) * 0.07}s`, color: COLORS[i % COLORS.length], round: i % 3 === 0,
}));

export default function HeldConfetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl">
      {PIECES.map((p, i) => (
        <span key={i} className={`held-confetti ${p.color}`} style={{ left: p.left, animationDelay: p.delay, ...(p.round ? { width: 8, height: 8, borderRadius: 99 } : {}) }} />
      ))}
    </div>
  );
}
