import LectureCardHead from "@/components/lecturer/LectureCardHead";
import LectureCardFacts from "@/components/lecturer/LectureCardFacts";
import LectureOpenable from "@/components/lecturer/LectureOpenable";
import { ChevronLeft } from "lucide-react";
import { useLectureDetails } from "@/lib/lecture-details-context";

// הודעות סגירה מובלטות בתוך כרטיס הפנייה.
const NOTICE = {
  "הזימון נסגר": { box: "border-[#f0c36d] bg-[#fff6e0]", text: "text-[#7a5200]", note: "תודה על הזמינות. הפעם זה לא הסתדר, נשמח לחזור אליך בהזדמנות הבאה." },
  "הזימון בוטל": { box: "border-[#e8a598] bg-[#fdecea]", text: "text-[#9a3b26]", note: "ההרצאה בוטלה ואין צורך בתשובה נוספת" },
};

export default function HistoryRow({ request }) {
  const notice = NOTICE[request.outcome];
  const tone = request.outcome === "התקיימה" ? "bg-[#e3f3e6] text-[#2f6b3a]" : "bg-[#eef1f2] text-[#5d7378]";
  const openLecture = useLectureDetails();
  // לחיצה על הכרטיס פותחת את פרטי ההרצאה המלאים.
  const onOpen = openLecture && request.opportunityId ? () => openLecture(request.opportunityId, { ...request, date: request.oppDate }) : null;
  return (
    <LectureOpenable onOpen={onOpen} className={`mb-2 rounded-xl border bg-white px-4 py-3 ${notice ? notice.box : "border-[#d5e2e4]"}`}>
      <LectureCardHead item={{ ...request, date: request.oppDate }}>
        {notice ? (
          <span className={`shrink-0 text-[15px] font-bold ${notice.text}`}>{request.outcome}</span>
        ) : (
          <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${tone}`}>{request.outcome}</span>
        )}
        {onOpen && <ChevronLeft className="h-4 w-4 shrink-0 text-[#7b8f93]" aria-hidden />}
      </LectureCardHead>
      <LectureCardFacts item={request} />
      {notice && <p className={`mt-2 text-[13px] ${notice.text}`}>{notice.note}</p>}
    </LectureOpenable>
  );
}