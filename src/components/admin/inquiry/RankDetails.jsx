import { rankSummary } from "@/lib/lecturer-ranking";

// הראיות שמאחורי ההמלצה, בשתי קבוצות קבועות: התאמת ערכים והוגנות.
// אין כאן חישוב — רק מה שהדירוג הקיים כבר מחזיר.
export default function RankDetails({ rank }) {
  const [match, fairness] = rankSummary(rank);
  return (
    <span className="mt-1 block space-y-0.5">
      <span className="flex flex-wrap items-baseline gap-x-1.5 text-[12px] leading-snug">
        <span className="shrink-0 font-semibold text-primary">{match}</span>
        {rank.matched.length > 0 && (
          <span className="min-w-0 truncate text-muted-foreground">· {rank.matched.join(" · ")}</span>
        )}
      </span>
      <span className="block text-[12px] leading-snug text-muted-foreground">{fairness}</span>
    </span>
  );
}