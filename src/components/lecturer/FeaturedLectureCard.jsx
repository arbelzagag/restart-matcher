import { daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";

// ההרצאה הקרובה ביותר — הכרטיס הבולט של המסך.
export function FeaturedLectureCard({ lecture }) {
  if (!lecture) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-primary/30 bg-card shadow-sm">
      <div className="h-1.5 w-full bg-primary" />
      <div className="p-6">
        <LectureCardHead item={lecture} size="lg">
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">ההרצאה הקרובה</span>
          <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{relativeLabel(daysFromToday(lecture.date))}</span>
        </LectureCardHead>
        <LectureCardFacts item={lecture} status={`שובצת · ${lecture.participants} משתתפים`} />
      </div>
    </div>
  );
}

export default FeaturedLectureCard;