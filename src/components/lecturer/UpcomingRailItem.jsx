import { formatDateLong, formatMoney } from "@/lib/lecturer-format";

// הרצאה בפאנל "הרצאות ב7 ימים הקרובים" — כל הפרטים מוצגים, בלי פתיחה נפרדת.
export function UpcomingRailItem({ lecture }) {
  const meta = [lecture.time, lecture.location, lecture.participants ? `${lecture.participants} משתתפים` : null].filter(Boolean);
  return (
    <div className="rounded-xl border border-[#e3eced] bg-[#f8fbfb] px-4 py-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="block text-[13px] font-semibold text-[#00808f]">{formatDateLong(lecture.date)}</span>
          <h3 className="mt-1 text-[16px] font-bold leading-snug text-[#25383D]">{lecture.topic}</h3>
          {lecture.org && <p className="mt-0.5 text-[14px] text-[#5d7378]">{lecture.org}</p>}
          {meta.length > 0 && <p className="mt-1 text-[13px] text-[#5d7378]">{meta.join(" · ")}</p>}
        </div>
        {lecture.fee != null && (
          <span className="shrink-0 rounded-full bg-[#e0f4f7] px-3 py-1 text-[13px] font-semibold text-[#00808f]">
            {formatMoney(lecture.fee)}
          </span>
        )}
      </div>
    </div>
  );
}

export default UpcomingRailItem;