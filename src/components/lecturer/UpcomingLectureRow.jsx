import { daysFromToday, relativeLabel } from "@/lib/lecturer-format";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";

// הרצאה מתוכננת נוספת — אותו מבנה כמו שאר הכרטיסים.
export function UpcomingLectureRow({ lecture }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <LectureCardHead item={lecture}>
        <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{relativeLabel(daysFromToday(lecture.date))}</span>
      </LectureCardHead>
      <LectureCardFacts item={lecture} status={`שובצת · ${lecture.participants} משתתפים`} />
    </div>
  );
}

export default UpcomingLectureRow;