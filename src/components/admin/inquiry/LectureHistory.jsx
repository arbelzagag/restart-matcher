import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";

// הרצאות שהתקיימו בתקופת המדידה שמשמשת בפועל את מנגנון ההוגנות.
export default function LectureHistory({ done = 0 }) {
  return (
    <span className="flex flex-col gap-1 md:border-s md:border-board-match/15 md:ps-4">
      {/* בדסקטופ הכותרת ותקופת המדידה בשורת הכותרות המשותפת */}
      <span className="text-[12px] font-semibold text-muted-foreground md:sr-only">הרצאות שהתקיימו</span>
      <span className="text-[19px] font-bold leading-none tabular-nums text-foreground">{done}</span>
      <span className="text-[12px] leading-snug text-muted-foreground md:sr-only">ב־{MEASUREMENT_MONTHS} החודשים האחרונים</span>
    </span>
  );
}