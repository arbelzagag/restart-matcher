import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import { cn } from "@/lib/utils";

// הראיות שמאחורי ההמלצה, בשתי קבוצות מיושרות: התאמת ערכים וחלוקת הרצאות.
// אין כאן חישוב — רק מה שהדירוג הקיים כבר מחזיר (הערכים התואמים ומספר ההרצאות בתקופת המדידה).
export default function RankDetails({ rank }) {
  const total = rank.total || 0;
  const got = rank.matched.length;
  const done = rank.done || 0;
  const segments = Math.min(total, 6);

  return (
    <span className="mt-1.5 grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-x-2 gap-y-1 text-[11.5px] leading-snug">
      <span className="font-semibold text-muted-foreground">התאמת ערכים</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5">
          {segments > 0 && (
            <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: segments }).map((_, i) => (
                <span key={i} className={cn("h-1.5 w-2.5 rounded-full", i < got ? "bg-primary" : "bg-primary/15")} />
              ))}
            </span>
          )}
          <span className="font-semibold text-primary">{total ? `${got} מתוך ${total}` : "לא נבחרו ערכים ללקוח"}</span>
        </span>
        {got > 0 && <span className="truncate text-muted-foreground">{rank.matched.join(" · ")}</span>}
      </span>

      <span className="font-semibold text-muted-foreground">חלוקת הרצאות</span>
      <span className="text-muted-foreground">
        <span className="font-semibold text-foreground">{done === 1 ? "הרצאה אחת" : `${done} הרצאות`}</span>
        {done === 1 ? " שהתקיימה" : " שהתקיימו"} ב־{MEASUREMENT_MONTHS} החודשים האחרונים
      </span>
    </span>
  );
}