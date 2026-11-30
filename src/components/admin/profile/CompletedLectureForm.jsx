import { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import StarRating from "./StarRating";

// נפתח רק אחרי שההרצאה התקיימה: משתתפים בפועל ודירוג הלקוח.
export default function CompletedLectureForm({ opportunity, onUpdate }) {
  const [attendees, setAttendees] = useState(opportunity.actualAttendees ?? "");
  useEffect(() => setAttendees(opportunity.actualAttendees ?? ""), [opportunity.actualAttendees]);

  const commitAttendees = () => {
    const value = attendees === "" ? null : Number(attendees);
    if (value !== (opportunity.actualAttendees ?? null)) onUpdate({ actualAttendees: value });
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <ClipboardCheck className="h-5 w-5 text-primary" />
        <h2 className="text-[20px] font-bold text-foreground">סיכום ההרצאה</h2>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-8">
        <label className="space-y-1">
          <span className="block text-[13px] text-muted-foreground">משתתפים בפועל</span>
          <Input
            type="number"
            min={0}
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            onBlur={commitAttendees}
            className="h-9 w-32 text-[15px]"
          />
        </label>
        <div className="space-y-1">
          <span className="block text-[13px] text-muted-foreground">דירוג הלקוח</span>
          <StarRating value={opportunity.clientRating} onChange={(n) => onUpdate({ clientRating: n })} />
        </div>
      </div>
    </section>
  );
}