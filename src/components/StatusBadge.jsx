const STATUS = {
  "חדשה": { cls: "bg-blue-50 text-blue-700 ring-blue-200", dot: "bg-blue-500" },
  "פרטים אושרו": { cls: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  "ממתין לתשובות": { cls: "bg-purple-50 text-purple-700 ring-purple-200", dot: "bg-purple-500" },
  "מרצה נבחר": { cls: "bg-primary/10 text-primary ring-primary/30", dot: "bg-primary" },
  "אושרה": { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  "בוצעה": { cls: "bg-muted text-muted-foreground ring-border", dot: "bg-muted-foreground" },
};

export function StatusBadge({ status, size = "md" }) {
  const s = STATUS[status] || STATUS["חדשה"];
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full ring-1 ring-inset font-medium ${pad} ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export default StatusBadge;