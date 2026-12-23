import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { lecturerById } from "@/lib/live-data";

// המרצה שנבחר עדכן שאינו יכול: הודעה קצרה ברגע שהגיעה. השיבוץ לא משתנה אוטומטית — ההחלטה אצל ניר.
export function AssignmentRiskAlert({ opps }) {
  const atRisk = opps.filter((o) => o.assignmentAtRisk);
  const seen = useRef(null);

  useEffect(() => {
    const ids = new Set(atRisk.map((o) => o.id));
    if (seen.current) {
      atRisk.filter((o) => !seen.current.has(o.id)).forEach((o) => {
        toast.warning("השיבוץ בסיכון", { description: `${nameOf(o)}: עדכון שאין אפשרות להגיע — ${o.org}` });
      });
    }
    seen.current = ids;
  }, [atRisk.map((o) => o.id).join(",")]);

  // הפס האדום הוסר מהלוח: ההתראה הקבועה בפעמון, והכרטיס עצמו מסומן במסגרת. נשארת רק הודעה קצרה ברגע שהגיעה.
  return null;
}

const nameOf = (o) => lecturerById(o.lecturer)?.name || "המרצה";

export default AssignmentRiskAlert;