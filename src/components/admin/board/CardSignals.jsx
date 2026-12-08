import { CalendarClock, Clock } from "lucide-react";

// חיוויים קומפקטיים באזור ״התאמה ושיבוץ״: הצעת מועד חלופי (כחול) וזמן ההמתנה לתשובה (משני).
const TONE = { alt: "text-board-sales", wait: "text-board-muted" };
const ICON = { alt: CalendarClock, wait: Clock };

export default function CardSignals({ signals }) {
  if (!signals.length) return null;
  return (
    <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] font-medium leading-snug">
      {signals.map((s) => {
        const Icon = ICON[s.tone];
        return (
          <span key={s.key} className={`inline-flex min-w-0 items-center gap-1 ${TONE[s.tone]}`} title={s.title}>
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{s.text}</span>
          </span>
        );
      })}
    </div>
  );
}