import { cn } from "@/lib/utils";

// מוני מצב הבקשות — רק כשכבר נשלחו בקשות, כדי לא להציג אפסים חסרי משמעות.
export default function LecturerCounters({ invited = [] }) {
  if (!invited.length) return null;
  const items = [
    { label: "נשלחו", value: invited.filter((r) => r.sendStatus !== "draft").length, cls: "text-foreground" },
    { label: "ממתינים", value: invited.filter((r) => r.status === "pending").length, cls: "text-muted-foreground" },
    { label: "אישרו", value: invited.filter((r) => r.status === "approved").length, cls: "text-primary" },
    { label: "לא זמינים", value: invited.filter((r) => r.status === "declined").length, cls: "text-destructive/80" },
  ];
  return (
    <div className="flex items-stretch divide-x divide-border/70 rounded-xl border border-border bg-card">
      {items.map((i) => (
        <div key={i.label} className="min-w-[62px] px-3 py-1.5 text-center">
          <div className={cn("text-[17px] font-bold leading-tight", i.cls)}>{i.value}</div>
          <div className="text-[11px] font-semibold text-muted-foreground">{i.label}</div>
        </div>
      ))}
    </div>
  );
}