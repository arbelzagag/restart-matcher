import { rankSummary } from "@/lib/lecturer-ranking";

// למה המרצה מומלץ: כמות הערכים התואמים, כמות ההרצאות שהתקיימו, ותגיות הערכים התואמים.
export default function RankDetails({ rank }) {
  return (
    <span className="block text-[12px] text-muted-foreground">
      <span className="block font-semibold text-primary">{rankSummary(rank)}</span>
      {rank.matched.length > 0 && <span className="block truncate">{rank.matched.join(" · ")}</span>}
    </span>
  );
}