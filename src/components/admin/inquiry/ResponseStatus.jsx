import { cn } from "@/lib/utils";

// מצב התשובה בכרטיס — תגית קטנה בצבע סמנטי; הכרטיס עצמו נשאר לבן.
const STATUS = {
  approved: { label: "אישר זמינות", cls: "bg-[hsl(144_45%_94%)] text-[hsl(144_56%_28%)]", dot: "bg-[hsl(144_56%_34%)]" },
  pending: { label: "ממתין לתשובה", cls: "bg-[hsl(14_60%_96%)] text-[hsl(12_52%_40%)]", dot: "bg-[hsl(12_52%_46%)]" },
  alt: { label: "הציע מועד חלופי", cls: "bg-board-sales-soft text-board-sales", dot: "bg-board-sales" },
  declined: { label: "לא זמין", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground/40" },
};

export default function ResponseStatus({ group }) {
  const s = STATUS[group];
  if (!s) return null;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-bold", s.cls)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  );
}

// משך ההמתנה לתשובה — לפי מועד שליחת הבקשה בלבד; בלי ספי דחיפות.
export function waitingText(sentAt) {
  if (!sentAt) return "";
  const s = String(sentAt);
  const at = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`).getTime();
  if (Number.isNaN(at)) return "";
  const days = Math.floor((Date.now() - at) / 86400000);
  if (days < 1) return "ממתינים פחות מיום";
  return days === 1 ? "ממתינים יום אחד" : `ממתינים ${days} ימים`;
}