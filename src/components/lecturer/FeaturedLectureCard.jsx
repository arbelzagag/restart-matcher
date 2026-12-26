import { daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { ChevronLeft } from "lucide-react";
import { useLectureDetails } from "@/lib/lecture-details-context";

// ההרצאה הקרובה ביותר — הכרטיס הבולט של המסך.
export function FeaturedLectureCard({ lecture }) {
  const openLecture = useLectureDetails();
  if (!lecture) return null;
  // לחיצה על הכרטיס פותחת את פרטי ההרצאה המלאים (lecture.id = מזהה ההזמנה).
  const onOpen = openLecture ? () => openLecture(lecture.id, lecture) : null;
  return (
    <LectureOpenable onOpen={onOpen} className="overflow-hidden rounded-2xl border border-primary/30 bg-card shadow-sm">
      <div className="h-1.5 w-full bg-primary" />
      <div className="p-6">
        <LectureCardHead item={lecture} size="lg">
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">ההרצאה הקרובה</span>
          <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{relativeLabel(daysFromToday(lecture.date))}</span>
          {onOpen && <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
        </LectureCardHead>
        {/* בלי מספר משתתפים — רק ״שובצת״ (ולא ״0 משתתפים״). */}
        <LectureCardFacts item={lecture} status={`שובצת${lecture.participants ? ` · ${lecture.participants} משתתפים` : ""}`} />
      </div>
    </LectureOpenable>
  );
}

export default FeaturedLectureCard;