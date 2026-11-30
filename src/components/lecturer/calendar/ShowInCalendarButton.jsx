import { CalendarDays } from "lucide-react";

// כפתור קטן בכל פנייה — פותח את הלוח בשכבה, על תאריך הפנייה.
export default function ShowInCalendarButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#b5e2e8] bg-[#f3fbfc] px-3 text-[13px] font-semibold text-[#00707a] transition-colors hover:bg-[#e0f4f7]"
    >
      <CalendarDays className="h-3.5 w-3.5" aria-hidden />
      הצג בלוח
    </button>
  );
}