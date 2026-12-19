import { useState } from "react";
import { CalendarDays, ChevronDown, MapPin, Users } from "lucide-react";
import { formatDateLong, daysFromToday, relativeLabel, dayOfMonth, monthShort } from "@/lib/lecturer-format";
import { LectureDetail } from "@/components/lecturer/LectureDetail";
import { WithdrawControl } from "@/components/lecturer/WithdrawControl";

// הרצאה נוספת — שורה קומפקטית שנפתחת לפרטים המלאים.
export function UpcomingLectureRow({ lecture, onChanged }) {
  const [open, setOpen] = useState(false);
  const days = daysFromToday(lecture.date);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-colors hover:border-primary/30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-4 p-4 text-start transition-colors hover:bg-accent/30"
      >
        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted text-foreground">
          <span className="text-base font-bold leading-none">{dayOfMonth(lecture.date) ?? "—"}</span>
          <span className="mt-0.5 text-[10px] leading-none text-muted-foreground">{monthShort(lecture.date)}</span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-foreground">{lecture.topic}</span>
          <span className="mt-1 block truncate text-xs text-muted-foreground">
            {[lecture.org, formatDateLong(lecture.date), lecture.time, lecture.location].filter(Boolean).join(" · ")}
          </span>
        </span>

        {lecture.withdrawn && (
          <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">עדכנת שאינך יכול/ה</span>
        )}
        <span className="hidden shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground sm:inline">
          {relativeLabel(days)}
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="grid gap-4 border-t border-border bg-muted/30 p-4 sm:grid-cols-2">
          <LectureDetail icon={CalendarDays} label="מועד" value={`${formatDateLong(lecture.date)} · ${lecture.time}`} />
          <LectureDetail icon={MapPin} label="מיקום" value={lecture.location} />
          <LectureDetail icon={Users} label="משתתפים" value={`${lecture.participants} משתתפים`} />
          <div className="sm:col-span-2"><WithdrawControl lecture={lecture} onChanged={onChanged} /></div>
        </div>
      )}
    </div>
  );
}

export default UpcomingLectureRow;