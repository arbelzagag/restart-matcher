import { CalendarClock, Check, Clock, Hourglass, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { responseGroupOf } from "@/lib/response-groups";

// מוני מצב הבקשות — מצב סמנטי אחד לכל מונה, וכל מונה משמש גם כסינון לרשימת התשובות.
// המספר קודם ואחריו תווית מפורשת ואייקון — לא מסתמכים על צבע בלבד. כל בקשה נספרת בקבוצה אחת בלבד.
const ITEMS = [
  { key: "all", label: "נשלחו", text: "text-foreground", active: "border-foreground/20 bg-muted" },
  { key: "approved", label: "אישרו זמינות", icon: Check, text: "text-signal-ok", active: "border-signal-ok/40 bg-signal-ok-soft" },
  { key: "interested", label: "מעוניינים · מועד פתוח", icon: Hourglass, text: "text-[#4b3db0]", active: "border-[#9d92e6] bg-[#efedfc]", hideEmpty: true },
  { key: "pending", label: "ממתינים לתשובה", icon: Clock, text: "text-signal-wait", active: "border-signal-wait/35 bg-signal-wait-soft" },
  { key: "alt", label: "הציע מועד חלופי", icon: CalendarClock, text: "text-signal-alt", active: "border-signal-alt/30 bg-signal-alt-soft" },
  { key: "declined", label: "לא זמינים", icon: XCircle, text: "text-muted-foreground", active: "border-border bg-muted/70" },
];

export default function LecturerCounters({ invited = [], filter = "all", onFilter }) {
  if (!invited.length) return null;
  const count = (key) => (key === "all" ? invited.length : invited.filter((r) => responseGroupOf(r) === key).length);

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="סינון בקשות זמינות">
      {ITEMS.filter((i) => !i.hideEmpty || count(i.key) > 0).map((i) => {
        const n = count(i.key);
        const on = filter === i.key;
        const Icon = i.icon;
        return (
          <button
            key={i.key}
            type="button"
            aria-pressed={on}
            onClick={() => onFilter?.(on && i.key !== "all" ? "all" : i.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors",
              on ? i.active : "border-transparent hover:bg-muted/60",
              i.text,
              !on && !n && "opacity-45"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />}
            <span className="tabular-nums text-[15px] font-bold leading-none">{n}</span>
            <span>{i.label}</span>
          </button>
        );
      })}
    </div>
  );
}