import { cn } from "@/lib/utils";

// היסטוריית טיפול: אירועים מתועדים בלבד, מהחדש לישן. גלילה פנימית כשהרשימה ארוכה.
export default function TreatmentTimeline({ events }) {
  if (!events.length) return null;
  return (
    <ol className="max-h-[300px] overflow-y-auto">
      {events.map((e, i) => (
        <li key={e.key} className="relative flex gap-2.5 pb-2.5 last:pb-0">
          {i < events.length - 1 && (
            <span aria-hidden="true" className="absolute -bottom-1.5 start-[3.5px] top-3.5 w-px bg-border" />
          )}
          <span
            aria-hidden="true"
            className={cn(
              "mt-1.5 h-2 w-2 shrink-0 rounded-full border-2",
              i === 0 ? "border-primary bg-primary" : "border-primary/50 bg-card"
            )}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold text-foreground">{e.title}</span>
              <span dir="ltr" className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">{e.when}</span>
            </div>
            {e.meta && <p className="text-[12px] font-semibold leading-snug text-primary">{e.meta}</p>}
            {e.detail && <p className="whitespace-pre-line text-[12.5px] leading-snug text-foreground/80">{e.detail}</p>}
            {e.followup && <p className="text-[11.5px] leading-snug text-muted-foreground">{e.followup}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}