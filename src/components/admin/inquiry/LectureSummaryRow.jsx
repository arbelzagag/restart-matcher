import { useEffect, useState } from "react";
import { useOpportunityStore } from "@/lib/opportunityStore";

// אחרי שההרצאה התקיימה: משתתפים בפועל, נשמר ביציאה מהשדה.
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
    <div className="flex items-center justify-between gap-4 py-4">
      <span className="text-[15px] font-semibold text-foreground">משתתפים בפועל</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        className="w-28 border-0 border-b border-border bg-transparent py-1.5 text-left text-[15px] focus:border-primary focus:outline-none"
      />
    </div>
  );
}