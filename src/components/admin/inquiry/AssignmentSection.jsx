import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, UserCheck } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";

// כותרת אזור השיבוץ — מוצגת בשורת הכותרות של מרחב העבודה.
export const assignmentTitle = (stageNum) => (stageNum >= 6 ? "סיכום ההרצאה" : stageNum >= 5 ? "ההרצאה מתוכננת" : "שיבוץ מרצה");

// המרצה שנבחר להרצאה (אחרי השיבוץ). לפני השיבוץ, הבחירה והשיבוץ נעשים במרכז המרצים והזמינות.
export default function AssignmentSection({ opportunity: o, stageNum }) {
  const { lecturers, updateOpportunity } = useOpportunityStore();
  const [busy, setBusy] = useState(false);
  const lecturer = lecturers.find((l) => l.id === o.lecturer);
  const release = async () => {
    setBusy(true);
    await updateOpportunity(o.id, { lecturer: "", status: "ממתין לתשובות" });
    setBusy(false);
  };

  return (
    <section id="assign" className="scroll-mt-6 rounded-2xl border border-board-match/30 bg-board-match-soft/60 p-4 md:p-5">
      <p className="text-[13px] text-muted-foreground">{o.lecturer ? "המרצה שנבחר להרצאה" : "טרם שובץ מרצה להרצאה"}</p>

      {o.lecturer && (
        <div className="mt-3 flex items-center justify-between gap-4 rounded-xl bg-card px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <LecturerThumb lecturer={lecturer} />
            <div>
              <Link
                to="/lecturers/$lecturerId"
                params={{ lecturerId: o.lecturer }}
                className="text-[15px] font-semibold text-foreground hover:text-primary"
              >
                {lecturer?.name || "מרצה"}
              </Link>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-board-match">
                <UserCheck className="h-3 w-3" /> נבחר לשיבוץ
                {(o.preferred || []).includes(o.lecturer) && <PreferredMark />}
              </div>
            </div>
          </div>
          {stageNum < 6 && (
            <button
              type="button"
              onClick={release}
              disabled={busy}
              className="text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "החלפת מרצה"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}