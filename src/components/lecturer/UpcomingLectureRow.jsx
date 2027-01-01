import { daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { ChevronLeft } from "lucide-react";
import { useLectureDetails } from "@/lib/lecture-details-context";
import { WithdrawControl } from "@/components/lecturer/WithdrawControl";

// הרצאה מתוכננת נוספת — אותו מבנה כמו שאר הכרטיסים.
export function UpcomingLectureRow({ lecture, onChanged }) {
  const openLecture = useLectureDetails();
  // לחיצה על הכרטיס פותחת את פרטי ההרצאה המלאים (lecture.id = מזהה ההזמנה).
  const onOpen = openLecture ? () => openLecture(lecture.id, lecture) : null;
  return (
    <LectureOpenable onOpen={onOpen} hasActions className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <LectureCardHead item={lecture} onOpen={onOpen}>
        {lecture.withdrawn && (
          <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">עדכנת שאינך יכול/ה</span>
        )}
        <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{relativeLabel(daysFromToday(lecture.date))}</span>
        {onOpen && <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
      </LectureCardHead>
      {/* בלי מספר משתתפים — רק ״שובצת״ (ולא ״0 משתתפים״). */}
      <LectureCardFacts item={lecture} status={`שובצת${lecture.participants ? ` · ${lecture.participants} משתתפים` : ""}`} />
      <div data-no-open><WithdrawControl lecture={lecture} onChanged={onChanged} /></div>
    </LectureOpenable>
  );
}

export default UpcomingLectureRow;