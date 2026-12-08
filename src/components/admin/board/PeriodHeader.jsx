import { ChevronDown } from "lucide-react";

// כותרת קבוצה בתוך תת־קטגוריה: תווית שקטה, מונה, קו דק בגוון הקבוצה וחץ לכיווץ. נשארת גלויה בגלילה.
// כיווץ משפיע על התצוגה בלבד — לא על המונים ולא על שיוך הפניות.
export default function PeriodHeader({ label, count, tone, open, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={`sticky top-0 z-[1] mt-1.5 flex w-full shrink-0 items-center gap-2 rounded px-1 py-1 text-start first:mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${tone.lane}`}
    >
      <span className={`shrink-0 text-[12.5px] font-semibold ${tone.name}`}>{label}</span>
      <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-board-muted">{count}</span>
      <span aria-hidden="true" className={`h-px flex-1 opacity-25 ${tone.bar}`} />
      <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 text-board-muted transition-transform duration-200 ${open ? "" : "-rotate-90"}`} />
    </button>
  );
}