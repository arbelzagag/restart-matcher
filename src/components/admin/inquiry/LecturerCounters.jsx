import { CalendarClock, Check, Clock, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// מוני מצב הבקשות — מצב סמנטי אחד לכל מונה, וכל מונה משמש גם כסינון לרשימת התשובות.
// המספר קודם ואחריו תווית מפורשת ואייקון — לא מסתמכים על צבע בלבד.
const ITEMS = [
  {
    key: "all",
    label: "נשלחו",
    text: "text-foreground",
    active: "border-foreground/20 bg-muted",
  },
  {
    key: "approved",
    label: "זמין",
    icon: Check,
    text: "text-[hsl(144_56%_28%)]",
    active: "border-[hsl(144_56%_34%)]/40 bg-[hsl(144_45%_94%)]",
  },
  {
    key: "pending",
    label: "ממתין לתשובה",
    icon: Clock,
    text: "text-[hsl(12_52%_40%)]",
    active: "border-[hsl(12_52%_46%)]/35 bg-[hsl(14_60%_96%)]",
  },
  {
    key: "declined",
    label: "לא זמין",
    icon: XCircle,
    text: "text-muted-foreground",
    active: "border-border bg-muted/70",
  },
  {
    key: "alt",
    label: "הציע מועד חלופי",
    icon: CalendarClock,
    text: "text-board-sales",
    active: "border-board-sales/30 bg-board-sales-soft",
  },
];

export default function LecturerCounters({ invited = [], filter = "all", onFilter }) {
  if (!invited.length) return null;
  const count = (key) =>
    key === "all"
      ? invited.length
      : key === "alt"
      ? invited.filter((r) => !!r.altDate).length
      : invited.filter((r) => r.status === key).length;

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="סינון תשובות מרצים">
      {ITEMS.map((i) => {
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