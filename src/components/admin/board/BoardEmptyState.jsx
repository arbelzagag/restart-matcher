import { Inbox, Plus, SearchX, X } from "lucide-react";

// מצב ריק אחד, מרכזי וקומפקטי — במקום קטגוריות ותתי־קטגוריות ריקות. סרגל הכלים והמונים נשארים מעליו.
// onClear — יש סינון פעיל: ניקוי מחזיר לכל הפעילות. בלי סינון: אין פניות פעילות כלל.
export default function BoardEmptyState({ title, hint, onClear, onNew }) {
  const Icon = onClear ? SearchX : Inbox;
  return (
    <div role="status" className="mx-auto mt-6 flex max-w-md flex-col items-center rounded-xl border border-board-line bg-card px-6 py-8 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-board-muted">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-[16px] font-semibold text-board-ink">{title}</p>
      {hint && <p className="mt-1 text-[13px] leading-relaxed text-board-muted">{hint}</p>}
      {onClear ? (
        <button type="button" onClick={onClear} className="btn-secondary mt-4 h-9 text-[13.5px]">
          <X className="h-4 w-4" /> ניקוי סינון
        </button>
      ) : (
        <button type="button" onClick={onNew} className="btn-primary mt-4 h-9 text-[13.5px]">
          <Plus className="h-4 w-4" /> פנייה חדשה
        </button>
      )}
    </div>
  );
}