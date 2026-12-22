import { CalendarDays, MapPin, Users } from "lucide-react";
import { formatDateLong, daysFromToday, relativeLabel, dayOfMonth, monthShort } from "@/lib/lecturer-format";
import { LectureDetail } from "@/components/lecturer/LectureDetail";
import { WithdrawControl } from "@/components/lecturer/WithdrawControl";

// ההרצאה הקרובה ביותר — הכרטיס הבולט של המסך.
export function FeaturedLectureCard({ lecture, onChanged }) {
  if (!lecture) return null;
  const days = daysFromToday(lecture.date);

  return (
    <div className="overflow-hidden rounded-2xl border border-primary/30 bg-card shadow-sm">
      <div className="h-1.5 w-full bg-primary" />
      <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start">
        <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <span className="text-3xl font-bold leading-none">{dayOfMonth(lecture.date) ?? "—"}</span>
          <span className="mt-1 text-xs leading-none opacity-90">{monthShort(lecture.date)}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
              ההרצאה הקרובה
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              {relativeLabel(days)}
            </span>
          </div>

          <h3 className="mt-2 text-xl font-semibold leading-snug text-foreground">{lecture.topic}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{lecture.org}</p>

          <div className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <LectureDetail icon={CalendarDays} label="מועד" value={`${formatDateLong(lecture.date)} · ${lecture.time}`} />
            <LectureDetail icon={MapPin} label="מיקום" value={lecture.location} />
            <LectureDetail icon={Users} label="משתתפים" value={`${lecture.participants} משתתפים`} />
          </div>
          <WithdrawControl lecture={lecture} onChanged={onChanged} />
        </div>
      </div>
    </div>
  );
}

export default FeaturedLectureCard;