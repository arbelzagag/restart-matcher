import { CalendarClock, Check, Hourglass, Send, X } from "lucide-react";
import { SIGNAL } from "@/lib/signal-tones";

// מוני תשובות הזמינות — שפה סמנטית אחת: נשלחו טורקיז, אישרו ירוק, סירבו אדום מעודן,
// ממתינים ענבר עדין, מועד חלופי כחול (כשהמונה קיים). אפס — אפור ניטרלי.
// הצבע חל על המספר, התווית והאייקון בלבד; רקע הסרגל נשאר אחיד.
const TONE = {
  sent: { cls: SIGNAL.sent, icon: Send },
  positive: { cls: SIGNAL.ok, icon: Check },
  negative: { cls: SIGNAL.declined, icon: X },
  waiting: { cls: SIGNAL.pending, icon: Hourglass },
  alt: { cls: SIGNAL.alt, icon: CalendarClock },
};

export default function CardCounters({ counters }) {
  return (
    <div className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-md bg-secondary/50 px-1 py-1.5">
      {counters.map((c) => {
        const tone = TONE[c.tone] || TONE.sent;
        const Icon = tone.icon;
        const color = Number(c.value) ? tone.cls : "text-board-muted/70";
        return (
          <div key={c.label} className={`flex min-w-0 flex-col items-center gap-1 ${color}`}>
            <span className="text-[17px] font-bold leading-none tabular-nums">{c.value}</span>
            <span className="inline-flex min-w-0 items-center gap-1 text-[11.5px] font-medium leading-none">
              <Icon className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span className="truncate">{c.label}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}