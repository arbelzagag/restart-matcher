import { cn } from "@/lib/utils";

// היסטוריית טיפול: אירועים מתועדים בלבד, מהחדש לישן. גלילה פנימית כשהרשימה ארוכה.
// סדר המידע ברשומה: תוצאה / מהות האירוע · סוג הפעולה ומי תיעד · תאריך ושעה · תוכן.
// אירוע עם activity הוא תיעוד שאפשר לתקן: ״עריכה״ מופיעה במעבר עכבר (בטלפון תמיד), והעורך נפתח במקום התוכן.
export default function TreatmentTimeline({ events, editingKey, onEdit, renderEditor }) {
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
              {e.activity && onEdit && editingKey !== e.key && (
                <button
                  type="button"
                  onClick={() => onEdit(e.key)}
                  className="shrink-0 rounded px-1 text-[12px] font-medium text-muted-foreground transition-opacity hover:text-primary focus:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                >
                  עריכה
                </button>
              )}
            </div>
            {e.meta && <p className="text-[12px] font-medium leading-snug text-muted-foreground">{e.meta}</p>}
            <p className="text-[11.5px] leading-snug tabular-nums text-muted-foreground">{e.when}</p>
            {editingKey === e.key && renderEditor ? renderEditor(e) : e.detail && <p className="mt-0.5 whitespace-pre-line text-[12.5px] leading-snug text-foreground/85">{e.detail}</p>}
            {e.followup && <p className="text-[11.5px] leading-snug text-muted-foreground">{e.followup}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}