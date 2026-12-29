import { cn } from "@/lib/utils";

// סיכום קצר בראש ״פניות אליי״: כמה מחכות לתשובה על הזמינות וכמה מחכות לשיבוץ. לחיצה מביאה לחלק המתאים בעמוד.
export default function RequestsSummary({ pending, awaiting, onPending, onAwaiting }) {
  const items = [
    { label: "ממתינות לזמינות", value: pending, onClick: onPending, strong: true },
    { label: "ממתינות לשיבוץ", value: awaiting, onClick: onAwaiting },
  ];
  return (
    <div className="mb-5 grid max-w-[440px] grid-cols-2 divide-x divide-x-reverse divide-border overflow-hidden rounded-xl border border-border bg-card">
      {items.map(({ label, value, onClick, strong }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          disabled={!value}
          className="flex items-baseline gap-2 px-4 py-3 text-start transition-colors enabled:hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
        >
          <span className={cn("text-[22px] font-bold leading-none tabular-nums", !value ? "text-muted-foreground" : strong ? "text-primary" : "text-foreground")}>{value}</span>
          <span className="text-[13.5px] leading-tight text-muted-foreground">{label}</span>
        </button>
      ))}
    </div>
  );
}
