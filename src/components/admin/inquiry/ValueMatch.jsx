import { cn } from "@/lib/utils";

// התאמת ערכים: כמה מהערכים שבחר הלקוח תואמים למרצה, מקטעים גרפיים ושמות הערכים התואמים.
// רק מה שהדירוג הקיים מחזיר — בלי אחוזים או ציון.
export default function ValueMatch({ rank }) {
  const total = rank.total || 0;
  const got = rank.matched.length;
  const segments = Math.min(total, 6);

  return (
    <span className="flex min-w-0 flex-col gap-1 md:border-s md:border-board-match/15 md:ps-4">
      {/* בדסקטופ הכותרת בשורת הכותרות המשותפת */}
      <span className="text-[12px] font-semibold text-muted-foreground md:sr-only">התאמת ערכים</span>
      {total ? (
        <>
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className={cn("text-[19px] font-bold leading-none tabular-nums", got ? "text-foreground" : "text-muted-foreground")}>
              {got}
              <span className="text-[13px] font-semibold text-muted-foreground"> מתוך {total}</span>
            </span>
            <span className="flex items-center gap-0.5" aria-hidden="true">
              {Array.from({ length: segments }).map((_, i) => (
                <span key={i} className={cn("h-1.5 w-3 rounded-full", i < got ? "bg-board-match" : "bg-board-match/15")} />
              ))}
            </span>
          </span>
          <span className="text-[12.5px] leading-snug text-muted-foreground">
            {got ? rank.matched.join(" · ") : "ללא ערכים תואמים"}
          </span>
        </>
      ) : (
        <span className="text-[13px] leading-snug text-muted-foreground">לא נבחרו ערכים ללקוח</span>
      )}
    </span>
  );
}