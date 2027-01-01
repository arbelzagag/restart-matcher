import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminKeepAssignedLecturer } from "@/lib/assignment-risk-fns";

// הרצאה בסיכון: המרצה המשובץ עדכן שאינו יכול. המרצה לא הוסר — ההחלטה אצל ניר:
// להשאיר אותו (אחרי שיחה, הוא בכל זאת מגיע) או להחליף מרצה (חזרה לבחירת מרצים, באישור).
export default function AssignmentRiskBanner({ opportunity: o, lecturerName, onReplace }) {
  const keep = useServerFn(adminKeepAssignedLecturer);
  const { reload } = useOpportunityStore();
  const [busy, setBusy] = useState(false);
  if (!o.assignmentAtRisk) return null;

  const keepLecturer = async () => {
    setBusy(true);
    const res = await keep({ data: { opportunityId: String(o.id) } }).catch(() => ({ ok: false }));
    setBusy(false);
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "העדכון נכשל, נסו שוב");
    toast.success("המרצה נשאר משובץ, הסימון ״בסיכון״ הוסר");
    reload();
  };

  return (
    <div role="alert" className="rounded-xl border border-[#f0c9c5] bg-[#fdf1f0] px-3.5 py-3">
      <p className="flex items-start gap-2 text-[14px] font-bold text-[#a8322a]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ההרצאה בסיכון: {lecturerName || "המרצה המשובץ"} עדכן/ה שאינו/ה יכול/ה להעביר אותה
      </p>
      {o.riskNote && <p className="mt-1 pr-6 text-[13px] text-[#7a3a34]">ההערה של המרצה: {o.riskNote}</p>}
      <p className="mt-1 pr-6 text-[12.5px] text-[#7a3a34]">המרצה לא הוסר/ה מההרצאה ולא נשלחו הודעות. כדאי לדבר איתו/ה ולהחליט:</p>
      <div className="mt-2.5 flex flex-wrap gap-2 pr-6">
        <button type="button" onClick={keepLecturer} disabled={busy} className="btn-secondary h-9 text-[13px]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "דיברנו, המרצה מגיע/ה · להשאיר"}
        </button>
        {onReplace && (
          <button type="button" onClick={onReplace} disabled={busy} className="btn-primary h-9 text-[13px]">החלפת מרצה</button>
        )}
      </div>
    </div>
  );
}
