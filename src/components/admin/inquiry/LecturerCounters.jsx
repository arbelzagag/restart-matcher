import { cn } from "@/lib/utils";

// מוני מצב הבקשות — ארבעה מצבים סמנטיים, וכל מונה משמש גם כסינון לרשימת הבקשות.
const ITEMS = [
  { key: "all", label: "נשלחו", dot: "bg-muted-foreground/40", text: "text-foreground", active: "border-foreground/20 bg-muted" },
  { key: "approved", label: "אישרו זמינות", dot: "bg-[hsl(144_56%_34%)]", text: "text-[hsl(144_56%_27%)]", active: "border-[hsl(144_56%_34%)]/40 bg-[hsl(144_45%_94%)]" },
  { key: "pending", label: "ממתינים", dot: "bg-board-match", text: "text-board-match", active: "border-board-match/40 bg-board-match-soft" },
  { key: "declined", label: "לא זמינים", dot: "bg-destructive/50", text: "text-destructive/80", active: "border-destructive/25 bg-destructive/10" },
];

export default function LecturerCounters({ invited = [], filter = "all", onFilter }) {
  if (!invited.length) return null;
  const count = (key) => (key === "all" ? invited.length : invited.filter((r) => r.status === key).length);

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="סינון בקשות זמינות">
      {ITEMS.map((i) => {
        const n = count(i.key);
        const on = filter === i.key;
        return (
          <button
            key={i.key}
            type="button"
            aria-pressed={on}
            onClick={() => onFilter?.(on && i.key !== "all" ? "all" : i.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[12px] font-semibold transition-colors",
              on ? i.active : "border-transparent hover:bg-muted/60",
              i.text,
              !on && !n && "opacity-45"
            )}
          >
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", i.dot)} />
            <span className="tabular-nums font-bold">{n}</span>
            {i.label}
          </button>
        );
      })}
    </div>
  );
}