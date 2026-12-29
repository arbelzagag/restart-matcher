import { Check, X } from "lucide-react";

// קישוטי הקונפטי בשני צידי הטקסט: x = איקס, אחרת נקודה. teal / tan.
const MARKS = [
  { x: "5%", y: 18, t: "x", c: "teal" },
  { x: "9%", y: 56, t: "dot", c: "tan" },
  { x: "13%", y: 30, t: "dot", c: "teal" },
  { x: "17%", y: 58, t: "x", c: "tan" },
  { x: "80%", y: 14, t: "x", c: "tan" },
  { x: "85%", y: 46, t: "dot", c: "teal" },
  { x: "90%", y: 22, t: "dot", c: "tan" },
  { x: "93%", y: 58, t: "x", c: "teal" },
];
const TEXT = { teal: "text-board-ops/60", tan: "text-board-match/60" };
const DOT = { teal: "bg-board-ops/60", tan: "bg-board-match/60" };

// הרגע השמח: פס קטן עם V, כותרת ושורה אחת. בראש חלון «השיבוץ הושלם», ובכרטיס ההרצאה מיד אחרי «התקיימה».
export default function MatchBanner({ title = "יש לנו מאץ׳!", children }) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-signal-ok-soft px-4 py-4">
      {MARKS.map((m, i) => (
        <span key={i} aria-hidden="true" className="match-confetti absolute max-sm:hidden" style={{ left: m.x, top: m.y, animationDelay: `${0.25 + i * 0.04}s` }}>
          {m.t === "x"
            ? <X className={`h-3 w-3 ${TEXT[m.c]}`} strokeWidth={3} />
            : <span className={`block h-1.5 w-1.5 rounded-full ${DOT[m.c]}`} />}
        </span>
      ))}
      <div className="relative flex items-center justify-center gap-3">
        <span className="match-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-board-ops/70 bg-card">
          <Check className="h-6 w-6 text-board-ops" strokeWidth={3} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[20px] font-bold leading-tight text-board-ops">{title}</p>
          {children && <p className="mt-0.5 text-[14px] font-semibold tabular-nums text-foreground">{children}</p>}
        </div>
      </div>
    </div>
  );
}
