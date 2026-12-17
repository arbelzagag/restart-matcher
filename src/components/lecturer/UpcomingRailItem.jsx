import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";

// הרצאה ברשימת ״הרצאות קרובות״ — אותה תבנית אחידה כמו שאר כרטיסי המרצה.
export function UpcomingRailItem({ lecture }) {
  return (
    <div className="rounded-xl border border-[#e3eced] bg-white px-4 py-3.5">
      <LectureCardHead item={lecture} />
      <LectureCardFacts item={lecture} status={`שובצת${lecture.participants ? ` · ${lecture.participants} משתתפים` : ""}`} />
    </div>
  );
}

export default UpcomingRailItem;