import { ChevronRight, ChevronLeft } from "lucide-react";

const NAV =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#d5e2e4] bg-white text-[#25383D] transition-colors hover:bg-[#EEF4F4]";

// כותרת חודש עם מעבר קודם / הבא, וחזרה להיום.
export default function CalendarMonthHeader({ month, onPrev, onNext, onToday }) {
  const title = month.toLocaleDateString("he-IL", { month: "long", year: "numeric" });
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="m-0 text-[22px] font-bold text-[#25383D] md:text-[26px]">{title}</h2>
      <div className="flex items-center gap-2">
        <button onClick={onToday} className="h-9 rounded-full border border-[#d5e2e4] bg-white px-4 text-sm font-semibold text-[#25383D] hover:bg-[#EEF4F4]">
          היום
        </button>
        <button onClick={onPrev} className={NAV} aria-label="החודש הקודם">
          <ChevronRight className="h-4 w-4" />
        </button>
        <button onClick={onNext} className={NAV} aria-label="החודש הבא">
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}