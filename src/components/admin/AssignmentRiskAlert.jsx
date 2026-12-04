import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { lecturerById } from "@/lib/live-data";

// אזהרה מיידית: המרצה שנבחר עדכן שאינו יכול. השיבוץ לא משתנה אוטומטית — ההחלטה אצל ניר.
export function AssignmentRiskAlert({ opps, onOpen }) {
  const atRisk = opps.filter((o) => o.assignmentAtRisk);
  const seen = useRef(null);

  useEffect(() => {
    const ids = new Set(atRisk.map((o) => o.id));
    if (seen.current) {
      atRisk.filter((o) => !seen.current.has(o.id)).forEach((o) => {
        toast.warning("השיבוץ בסיכון", { description: `${nameOf(o)} עדכן/ה שאינו/ה יכול/ה — ${o.org}` });
      });
    }
    seen.current = ids;
  }, [atRisk.map((o) => o.id).join(",")]);

  if (!atRisk.length) return null;

  return (
    <div className="rise-anim mt-5 rounded-[14px] border border-[#f0c9c5] bg-[#fdf1f0] p-4">
      <div className="flex items-center gap-2 text-[#a8322a]">
        <AlertTriangle className="h-5 w-5" />
        <h2 className="text-lg font-bold">שיבוץ בסיכון ({atRisk.length})</h2>
      </div>
      <p className="mt-1 text-sm text-[#7a3a34]">
        המרצה שנבחר/ה עדכן/ה שאינו/ה יכול/ה. המרצה לא הוסר/ה מההרצאה — ההחלטה על המשך השיבוץ בידיים שלך.
      </p>
      <div className="mt-3 space-y-2">
        {atRisk.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-white px-4 py-2.5">
            <span className="min-w-0 flex-1 text-[15px] font-semibold text-[#23404b]">
              {o.org} · {nameOf(o)}{o.date ? ` · ${o.date.split("-").reverse().join("/")}` : ""}
            </span>
            <button onClick={() => onOpen(o)} className="btn-secondary h-9">בדיקת אפשרויות</button>
          </div>
        ))}
      </div>
    </div>
  );
}

const nameOf = (o) => lecturerById(o.lecturer)?.name || "המרצה";

export default AssignmentRiskAlert;