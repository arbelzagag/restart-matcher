import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";

// הרצאות שהתקיימו בתקופת המדידה שמשמשת בפועל את מנגנון ההוגנות.
export default function LectureHistory({ done = 0 }) {
  return (
    <span className="pick-cell flex flex-col gap-1">
      {/* כשהעמודות פרוסות — הכותרת ותקופת המדידה בשורת הכותרות המשותפת */}
      <span className="pick-sr text-[12px] font-semibold text-muted-foreground">הרצאות שהתקיימו</span>
      <span className="text-[19px] font-bold leading-none tabular-nums text-foreground">{done}</span>
      <span className="pick-sr text-[12px] leading-snug text-muted-foreground">ב־{MEASUREMENT_MONTHS} החודשים האחרונים</span>
    </span>
  );
}