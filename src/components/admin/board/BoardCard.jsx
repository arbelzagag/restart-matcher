import { AlertTriangle } from "lucide-react";
import { nextActionOf } from "@/lib/next-action";
import { cardLines } from "@/lib/board-cards";

// כרטיס פנייה קומפקטי ולחיץ — שם הלקוח, מידע לפי שלב, ותמצית הפעולה הבאה. הפעולות עצמן במסך הפנייה.
export default function BoardCard({ o, history, nameOf, onOpen }) {
  const next = history ? null : nextActionOf(o);
  const risk = o.assignmentAtRisk;
  const mine = risk || next?.needsNir;
  const summary = risk ? "המרצה עדכן שאינו יכול · שיבוץ בסיכון" : next ? (next.needsNir ? next.action : next.waiting) : null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex h-full w-full flex-col rounded-lg border bg-card px-3 py-2.5 text-start transition-all hover:-translate-y-px hover:border-primary/40 hover:shadow-[0_6px_16px_rgba(18,54,59,.08)] ${
        risk ? "border-amber-300 border-s-[3px] border-s-amber-500" : "border-border"
      }`}
    >
      <div className="truncate text-[14px] font-bold leading-tight text-foreground">{o.org || o.contact || "פנייה"}</div>
      <dl className="mt-1.5 flex-1 space-y-0.5 text-[12px] leading-snug">
        {cardLines(o, nameOf).map(([label, value]) => (
          <div key={label} className="flex gap-1.5">
            <dt className="shrink-0 text-muted-foreground">{label}:</dt>
            <dd className="min-w-0 truncate font-semibold text-foreground" title={value}>{value}</dd>
          </div>
        ))}
      </dl>
      {summary && (
        <div className={`mt-2 flex items-center gap-1.5 border-t border-border pt-1.5 text-[11.5px] font-semibold ${risk ? "text-amber-700" : mine ? "text-primary" : "text-muted-foreground"}`}>
          {risk ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${mine ? "bg-primary" : "bg-muted-foreground/50"}`} />}
          <span className="truncate">{mine && !risk ? `ממתין לך · ${summary}` : summary}</span>
        </div>
      )}
    </button>
  );
}