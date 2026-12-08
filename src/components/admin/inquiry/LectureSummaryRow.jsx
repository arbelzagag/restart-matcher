import { useEffect, useState } from "react";
import { useOpportunityStore } from "@/lib/opportunityStore";

// משתתפים בפועל בהרצאה שהתקיימה — עריכה במקום, נשמר ביציאה מהשדה (כמו קודם).
export default function LectureSummaryRow({ opportunity: o }) {
  const { updateOpportunity } = useOpportunityStore();
  const [value, setValue] = useState(o.actualAttendees ?? "");
  useEffect(() => setValue(o.actualAttendees ?? ""), [o.actualAttendees]);
  const commit = () => {
    // הרצאה שהתקיימה תמיד עם מספר משתתפים — ערך ריק או לא תקין חוזר לערך השמור.
    if (!/^\d+$/.test(String(value).trim())) return setValue(o.actualAttendees ?? "");
    const next = Number(value);
    if (next !== (o.actualAttendees ?? null)) updateOpportunity(o.id, { actualAttendees: next });
  };
  return (
    <label className="inline-flex items-baseline gap-1.5">
      <span className="text-[12px] font-medium text-muted-foreground">בפועל</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        aria-label="מספר המשתתפים בפועל"
        className="w-20 border-0 border-b border-border bg-transparent py-0.5 text-[15px] font-semibold tabular-nums text-foreground focus:border-primary focus:outline-none"
      />
    </label>
  );
}