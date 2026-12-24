import { Bell, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

// היסטוריית טיפול: אירועים מתועדים בלבד, מהחדש לישן. גלילה פנימית כשהרשימה ארוכה.
// סדר המידע ברשומה: תוצאה / מהות האירוע · סוג הפעולה ומי תיעד · תאריך ושעה · תוכן.
// אירוע עם activity הוא תיעוד: במעבר עכבר (בטלפון תמיד) — עיפרון לעריכה ופעמון ענבר לתזכורת. העורך נפתח במקום התוכן.
// renderReminder(e, trigger) — עוטף את הפעמון בתפריט התזכורת.
export default function TreatmentTimeline({ events, editingKey, onEdit, renderEditor, renderReminder }) {
  if (!events.length) return null;
  return (
    <ol className="max-h-[300px] overflow-y-auto pe-1">
      {events.map((e, i) => (
        <li key={e.key} className="group relative flex gap-2.5 pb-3 last:pb-0">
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
              <p className="text-[13.5px] font-bold leading-snug text-foreground">{e.title}</p>
              {e.activity && editingKey !== e.key && (onEdit || renderReminder) && (
                <span className="flex shrink-0 items-center gap-1 transition-opacity focus-within:opacity-100 lg:opacity-0 lg:group-hover:opacity-100">
                  {renderReminder?.(e, (
                    <button type="button" aria-label="תזכורת על התיעוד" title="תזכורת"
                      className="grid h-6 w-6 place-items-center rounded-md border border-signal-pending/30 bg-card text-signal-pending hover:bg-signal-pending/10">
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ))}
                  {onEdit && (
                    <button type="button" onClick={() => onEdit(e.key)} aria-label="עריכת התיעוד" title="עריכה"
                      className="grid h-6 w-6 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary">
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </span>
              )}
            </div>
            {e.meta && <p className="text-[12px] font-medium leading-snug text-muted-foreground">{e.meta}</p>}
            <p title={e.whenTitle || undefined} className="flex flex-wrap items-center gap-x-1 text-[11.5px] leading-snug tabular-nums text-muted-foreground">
              {e.when}
              {e.edited && (
                <span className="inline-flex items-center gap-0.5">· <Pencil className="h-3 w-3" aria-hidden="true" /> {e.edited}</span>
              )}
            </p>
            {editingKey === e.key && renderEditor ? renderEditor(e) : e.detail && <p className="mt-0.5 whitespace-pre-line text-[12.5px] leading-snug text-foreground/85">{e.detail}</p>}
            {e.followup && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-signal-pending/10 px-2 py-0.5 text-[11px] font-medium text-signal-pending">
                <Bell className="h-3 w-3" aria-hidden="true" /> {e.followup}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}