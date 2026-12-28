// ── "דורש תשומת לב" בכותרת הפנייה (28.12): סימן קריאה אחד עם מספר הפריטים; לחיצה פותחת את הרשימה. ──
// אדום — יש פריט דחוף; כתום — רק תזכורות. אין פריטים ← אין אייקון.
// לכל פריט הפעולה שלו: "סנכרן עכשיו", "סיום מעקב", או מעבר לתיבה בעמוד שבה מחליטים (איש קשר, מועד למרצים).
import { useRef, useState } from "react";
import { ArrowLeft, BellRing, CalendarClock, CalendarX, CircleAlert, Loader2, RefreshCw, RefreshCwOff, Send, UserRoundSearch } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { attentionTone } from "@/lib/inquiry-attention";
import { cn } from "@/lib/utils";

const TONES = {
  red: {
    button: "border-signal-urgent/40 bg-signal-urgent/10 text-signal-urgent hover:bg-signal-urgent/15",
    icon: "bg-signal-urgent/10 text-signal-urgent",
    count: "bg-signal-urgent",
  },
  amber: {
    button: "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100",
    icon: "bg-amber-100 text-amber-700",
    count: "bg-amber-500",
  },
};
const DATE_ICONS = { red: CalendarX, amber: CalendarClock };
const ICONS = { monday: RefreshCwOff, contact_review: UserRoundSearch, date_resend: Send, followup: BellRing };
const iconOf = (it) => (it.key === "date" ? DATE_ICONS[it.tone] : ICONS[it.key]) || CircleAlert;

const linkClass = "inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:opacity-75 disabled:opacity-50";

function ItemAction({ action, sync, followup, onScroll }) {
  if (!action) return null;
  if (action.kind === "sync" && sync) {
    return (
      <button
        type="button"
        onClick={sync.start}
        disabled={sync.busy}
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {sync.busy ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-3 w-3" aria-hidden="true" />}
        {sync.busy ? "מסנכרן…" : action.label}
      </button>
    );
  }
  if (action.kind === "clear_followup" && followup) {
    return (
      <button type="button" onClick={followup.done} disabled={followup.busy} className={linkClass}>
        {followup.busy && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
        {action.label}
      </button>
    );
  }
  if (action.kind === "scroll") {
    return (
      <button type="button" onClick={() => onScroll(action.target)} className={linkClass}>
        {action.label}
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    );
  }
  return null;
}

export default function AttentionMenu({ items = [], sync = null, followup = null }) {
  const [open, setOpen] = useState(false);
  // מעבר לתיבה בעמוד: נגלל אחרי שהחלון נסגר, ובלי להחזיר את הפוקוס לאייקון (זה היה מחזיר את הגלילה למעלה).
  const pending = useRef(null);
  const tone = attentionTone(items);
  if (!tone) return null;

  const scrollTo = (target) => {
    pending.current = target;
    setOpen(false);
  };
  const onCloseAutoFocus = (e) => {
    const target = pending.current;
    if (!target) return;
    pending.current = null;
    e.preventDefault();
    const el = document.getElementById(target);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`דורש תשומת לב: ${items.length}`}
          title="דורש תשומת לב"
          className={cn(
            "relative grid h-8 w-8 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            TONES[tone].button,
          )}
        >
          <CircleAlert className="h-4 w-4" aria-hidden="true" />
          <span
            aria-hidden="true"
            className={cn(
              "absolute -left-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-card px-1 text-[10.5px] font-bold leading-none tabular-nums text-white",
              TONES[tone].count,
            )}
          >
            {items.length}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" dir="rtl" onCloseAutoFocus={onCloseAutoFocus} className="w-[380px] max-w-[calc(100vw-2rem)] p-0">
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
          <h2 className="text-[14.5px] font-bold text-foreground">דורש תשומת לב</h2>
          <span className="text-[12px] text-muted-foreground">{items.length === 1 ? "פריט אחד" : `${items.length} פריטים`}</span>
        </div>
        <ul>
          {items.map((it) => {
            const Icon = iconOf(it);
            return (
              <li key={it.key} className="flex items-start gap-3 border-t border-border px-4 py-3">
                <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full", TONES[it.tone]?.icon)}>
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-bold leading-snug text-foreground">{it.title}</p>
                  {it.detail && <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{it.detail}</p>}
                  {it.lines?.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 ps-4 text-[12.5px] leading-snug text-muted-foreground">
                      {it.lines.map((l, i) => (
                        <li key={i}>
                          {l.url ? (
                            <a href={l.url} target="_blank" rel="noreferrer" className="hover:text-primary hover:underline">
                              {l.text}
                            </a>
                          ) : (
                            l.text
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {(it.action || it.note) && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <ItemAction action={it.action} sync={sync} followup={followup} onScroll={scrollTo} />
                      {it.note && <span className="text-[11.5px] text-muted-foreground">{it.note}</span>}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
