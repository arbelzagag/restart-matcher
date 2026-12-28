import { ChevronLeft } from "lucide-react";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { useLectureDetails } from "@/lib/lecture-details-context";

// הרצאה ברשימת ״הרצאות קרובות״ — אותה תבנית אחידה כמו שאר כרטיסי המרצה.
// לחיצה פותחת את פרטי ההרצאה המלאים. הרשימה היא לשונית בעמוד הלוח — ולכן בלי ״הצג בלוח״ בחלון.
export function UpcomingRailItem({ lecture }) {
  const openLecture = useLectureDetails();
  const onOpen = openLecture ? () => openLecture(lecture.id, lecture, { fromCalendar: true }) : null;
  return (
    <LectureOpenable onOpen={onOpen} className="rounded-xl border border-[#e3eced] bg-white px-4 py-3.5">
      <LectureCardHead item={lecture}>
        {onOpen && <ChevronLeft className="h-4 w-4 shrink-0 text-[#7b8f93]" aria-hidden />}
      </LectureCardHead>
      <LectureCardFacts item={lecture} status={`שובצת${lecture.participants ? ` · ${lecture.participants} משתתפים` : ""}`} />
    </LectureOpenable>
  );
}

export default UpcomingRailItem;
