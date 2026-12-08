import { Check, X } from "lucide-react";

// קישוטי הקונפטי סביב סימן ה־V: x = איקס, אחרת נקודה. teal / tan.
const MARKS = [
  { x: "31%", y: 48, t: "x", c: "teal" },
  { x: "34%", y: 78, t: "dot", c: "teal" },
  { x: "36%", y: 111, t: "x", c: "tan" },
  { x: "41%", y: 36, t: "x", c: "tan" },
  { x: "44%", y: 42, t: "dot", c: "teal" },
  { x: "40%", y: 127, t: "dot", c: "tan" },
  { x: "56.5%", y: 30, t: "dot", c: "tan" },
  { x: "60.5%", y: 61, t: "dot", c: "teal" },
  { x: "64%", y: 43, t: "x", c: "teal" },
  { x: "67%", y: 76, t: "dot", c: "tan" },
  { x: "68.5%", y: 104, t: "x", c: "teal" },
  { x: "59%", y: 125, t: "x", c: "teal" },
];
const TEXT = { teal: "text-board-ops/60", tan: "text-board-match/60" };
const DOT = { teal: "bg-board-ops/60", tan: "bg-board-match/60" };

// פס ההצלחה של רגע השיבוץ: V במעגל, קונפטי עדין, ״יש לנו מאץ׳!״.
export default function MatchBanner() {
  return (
    <div className="relative overflow-hidden rounded-xl bg-signal-ok-soft px-4 pb-6 pt-10 text-center">
      {MARKS.map((m, i) => (
        <span key={i} aria-hidden="true" className="match-confetti absolute" style={{ left: m.x, top: m.y, animationDelay: `${0.25 + i * 0.04}s` }}>
          {m.t === "x"
            ? <X className={`h-3.5 w-3.5 ${TEXT[m.c]}`} strokeWidth={3} />
            : <span className={`block h-1.5 w-1.5 rounded-full ${DOT[m.c]}`} />}
        </span>
      ))}
      <div className="match-pop relative mx-auto flex h-[84px] w-[84px] items-center justify-center rounded-full bg-board-ops/15">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-board-ops/70 bg-card">
          <Check className="h-8 w-8 text-board-ops" strokeWidth={3} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-7 text-[26px] font-bold leading-tight text-board-ops">יש לנו מאץ׳!</p>
      <p className="mt-2 text-[15px] text-muted-foreground">ההרצאה שובצה בהצלחה</p>
    </div>
  );
}