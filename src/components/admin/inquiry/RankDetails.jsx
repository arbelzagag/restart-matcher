import { rankSummary } from "@/lib/lecturer-ranking";
import { cn } from "@/lib/utils";

// הראיות שמאחורי ההמלצה: כמה ערכים מהבקשה המרצה מלמד, אילו מהם, וכמה הרצאות כבר קיימו.
// אין כאן חישוב — רק מה שהדירוג הקיים כבר מחזיר.
export default function RankDetails({ rank }) {
  const total = rank.total || 0;
  const got = rank.matched.length;
  const [, fairness] = rankSummary(rank);
  const segments = Math.min(total, 6);

  return (
    <span className="mt-1 flex flex-col gap-1">
      <span className="flex items-center gap-1.5">
        {segments > 0 && (
          <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
            {Array.from({ length: segments }).map((_, i) => (
              <span
                key={i}
                className={cn("h-1.5 w-2.5 rounded-full transition-colors", i < got ? "bg-primary" : "bg-primary/15")}
              />
            ))}
          </span>
        )}
        <span className="text-[11.5px] font-semibold leading-none text-primary">
          {total ? `${got} מתוך ${total} ערכים תואמים` : "לא נבחרו ערכים ללקוח"}
        </span>
      </span>
      {got > 0 && (
        <span className="truncate text-[11.5px] leading-snug text-muted-foreground">{rank.matched.join(" · ")}</span>
      )}
      <span className="text-[11.5px] leading-snug text-muted-foreground">{fairness}</span>
    </span>
  );
}