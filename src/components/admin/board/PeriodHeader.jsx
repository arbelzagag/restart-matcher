// כותרת תקופה בתוך תת־קטגוריה: תווית שקטה, מונה וקו דק בגוון הקבוצה. נשארת גלויה בגלילה.
export default function PeriodHeader({ label, count, tone }) {
  return (
    <div className={`sticky top-0 z-[1] mt-1.5 flex shrink-0 items-center gap-2 px-1 py-1 first:mt-0 ${tone.lane}`}>
      <span className={`shrink-0 text-[12.5px] font-semibold ${tone.name}`}>{label}</span>
      <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-board-muted">{count}</span>
      <span aria-hidden="true" className={`h-px flex-1 opacity-25 ${tone.bar}`} />
    </div>
  );
}