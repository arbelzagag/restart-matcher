import { CalendarClock, Clock } from "lucide-react";
import SignalText from "@/components/SignalText";

// חיוויים קומפקטיים באזור ״התאמה ושיבוץ״: הצעת מועד חלופי (כחול) וזמן ההמתנה לתשובה (קורל מעודן).
const ICON = { alt: CalendarClock, wait: Clock };

export default function CardSignals({ signals }) {
  if (!signals.length) return null;
  return (
    <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
      {signals.map((s) => (
        <SignalText key={s.key} tone={s.tone} icon={ICON[s.tone]} title={s.title}>
          {s.text}
        </SignalText>
      ))}
    </div>
  );
}