import { topicLine } from "@/lib/topic-label";

const fmt = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("he-IL", { timeZone: "UTC" }) : "");

// הודעות סגירה מובלטות בתוך כרטיס הפנייה.
const NOTICE = {
  "הזימון נסגר": { box: "border-[#f0c36d] bg-[#fff6e0]", text: "text-[#7a5200]", note: "תודה על הזמינות. הפעם זה לא הסתדר, נשמח לחזור אליך בהזדמנות הבאה." },
  "הזימון בוטל": { box: "border-[#e8a598] bg-[#fdecea]", text: "text-[#9a3b26]", note: "ההרצאה בוטלה ואין צורך בתשובה נוספת" },
};

export default function HistoryRow({ request }) {
  const notice = NOTICE[request.outcome];
  const tone = request.outcome === "התקיימה" ? "bg-[#e3f3e6] text-[#2f6b3a]" : "bg-[#eef1f2] text-[#5d7378]";
  return (
    <div className={`mb-2 rounded-xl border bg-white px-4 py-3 ${notice ? notice.box : "border-[#d5e2e4]"}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-[#25383D]">{request.org}</p>
          <p className="truncate text-[13px] text-[#5d7378]">{topicLine(request.topic)} · {fmt(request.oppDate)}</p>
        </div>
        {notice ? (
          <span className={`shrink-0 text-[15px] font-bold ${notice.text}`}>{request.outcome}</span>
        ) : (
          <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${tone}`}>{request.outcome}</span>
        )}
      </div>
      {notice && <p className={`mt-2 text-[13px] ${notice.text}`}>{notice.note}</p>}
    </div>
  );
}