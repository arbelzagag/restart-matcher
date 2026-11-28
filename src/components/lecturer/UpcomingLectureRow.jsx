import { Calendar, MapPin, Users, Wallet } from "lucide-react";
import { formatDateLong, formatMoney, daysFromToday, relativeLabel, dayOfMonth, monthShort } from "@/lib/lecturer-format";

export function UpcomingLectureRow({ lecture }) {
  const days = daysFromToday(lecture.date);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
        <span className="text-lg font-bold leading-none">{dayOfMonth(lecture.date) ?? "—"}</span>
        <span className="mt-0.5 text-[11px] leading-none">{monthShort(lecture.date)}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-foreground">{lecture.topic}</div>
        <div className="truncate text-xs text-muted-foreground">{lecture.org}</div>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> {formatDateLong(lecture.date)} · {lecture.time}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> {lecture.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> {lecture.participants} משתתפים
          </span>
          {lecture.fee ? (
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              <Wallet className="h-3.5 w-3.5" /> {formatMoney(lecture.fee)}
            </span>
          ) : null}
        </div>
      </div>

      <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
        {relativeLabel(days)}
      </span>
    </div>
  );
}

export default UpcomingLectureRow;