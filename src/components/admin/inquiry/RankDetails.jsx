import { rankReason } from "@/lib/lecturer-ranking";

// למה המרצה במקום הזה: הערכים התואמים לבחירת הלקוח וכמות השיבוצים בתקופת המדידה.
export default function RankDetails({ rank }) {
  return (
    <span className="block text-[12px] text-muted-foreground" title={rankReason(rank)}>
      {rank.matched.length > 0 ? (
        <>
          <span className="font-semibold text-primary">{rank.matched.length} ערכים תואמים: </span>
          <span className="truncate">{rank.matched.join(" · ")}</span>
        </>
      ) : (
        "אין ערכים תואמים לבחירת הלקוח"
      )}
    </span>
  );
}