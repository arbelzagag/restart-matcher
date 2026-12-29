// ── תגית "בעיה בסנכרון" (החלטה 28.12): בכותרת של פנייה, כרטיס לקוח וכרטיס מרצה — רק כשיש בעיה בסנכרון עם Monday. ──
// אדום: הסנכרון נכשל. כתום: שינוי שלא עבר. לחיצה פותחת חלון: מתי סונכרן לאחרונה, הבעיות,
// "סנכרון עכשיו" (ננעל לדקה אחרי לחיצה) ו"פתיחה ב-Monday" של הבורד שיש בו בעיה. אין בעיה — אין תגית.
// הכללים: lib/monday/sync-problem. הנתונים והנעילה: useMondaySyncProblem.
import { useState } from "react";
import { ExternalLink, Loader2, RefreshCw, RefreshCwOff } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMondaySyncProblem } from "@/components/admin/useMondaySyncProblem";
import { cn } from "@/lib/utils";

const TONES = {
  red: "bg-signal-urgent/10 text-signal-urgent hover:bg-signal-urgent/15",
  amber: "bg-amber-50 text-amber-700 hover:bg-amber-100",
};

// size: "sm" — בשורה שמתחת לכותרת הפנייה ובכרטיס מרצה; "lg" — בכרטיס לקוח, ליד הכותרת הגדולה.
export default function MondaySyncTag({ entity, id, size = "sm", className }) {
  const [open, setOpen] = useState(false);
  const { problem, start, busy, lockLeft } = useMondaySyncProblem({ entity, id });
  if (!problem) return null;
  const big = size === "lg";
  const locked = lockLeft > 0;
  const linkLabel = (b) => (problem.boards.length > 1 ? `פתיחה ב-Monday · ${b.label}` : "פתיחה ב-Monday");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={problem.title}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            big && "px-2.5 py-1 text-[13px]",
            TONES[problem.tone],
            className,
          )}
        >
          <RefreshCwOff className={big ? "h-3.5 w-3.5" : "h-3 w-3"} aria-hidden="true" /> בעיה בסנכרון
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" dir="rtl" className="w-[370px] max-w-[calc(100vw-2rem)] p-0">
        <div className="px-4 pb-2 pt-3">
          <h2 className="text-[14.5px] font-bold text-foreground">סנכרון עם Monday</h2>
          {problem.last && <p className="text-[12px] text-muted-foreground">סונכרן לאחרונה: {problem.last}</p>}
        </div>
        <ul className="space-y-1.5 border-t border-border px-4 py-2.5">
          {problem.lines.map((l, i) => (
            <li key={i} className={cn("text-[12.5px] leading-snug", l.red ? "text-signal-urgent" : "text-amber-800")}>
              {l.text}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-4 py-2.5">
          <button
            type="button"
            onClick={start}
            disabled={busy || locked}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1 text-[12px] font-semibold text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3 w-3" aria-hidden="true" />}
            {busy ? "מסנכרן…" : "סנכרון עכשיו"}
          </button>
          {locked && !busy && <span className="text-[11.5px] text-muted-foreground">אפשר שוב בעוד {lockLeft} שניות</span>}
          {problem.boards.map((b) => (
            <a
              key={b.key}
              href={b.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline"
            >
              {linkLabel(b)} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
