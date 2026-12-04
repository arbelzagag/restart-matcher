import { useState } from "react";
import { UserCheck, CheckCircle2 } from "lucide-react";
import { ConversationGuide } from "./ConversationGuide";
import { MoreCandidates } from "./MoreCandidates";
import { lecturerById } from "@/lib/live-data";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";

// בחירת מרצה אחד מתוך מי שאישרו זמינות — השיבוץ וההודעות מתבצעים בשרת דרך חלונית השיבוץ.
export function StageSelected({ opportunity, onClose }) {
  const { reload } = useOpportunityStore();
  const approved = (opportunity.invited || []).filter((r) => r.status === "approved");
  const [selected, setSelected] = useState(opportunity.lecturer || approved[0]?.lecturerId || "");
  const [dialogOpen, setDialogOpen] = useState(false);
  const assigned = opportunity.lecturer ? lecturerById(opportunity.lecturer) : null;

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      {assigned ? (
        <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50/50 p-4">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          <div>
            <div className="text-[14px] text-muted-foreground">שובץ להרצאה</div>
            <div className="text-[18px] font-bold">{assigned.name}</div>
          </div>
        </div>
      ) : (
        <div>
          <h3 className="mb-1 text-[16px] font-bold">שיבוץ מרצה מבין מי שאישרו זמינות</h3>
          <p className="mb-3 text-[13px] text-muted-foreground">
            {approved.length > 0 ? `${approved.length} מרצים אישרו זמינות. בחר מרצה אחד לשיבוץ.` : "אין עדיין מרצים שאישרו זמינות."}
          </p>
          <div className="space-y-2">
            {approved.length === 0 && <MoreCandidates opportunityId={opportunity.id} />}
            {approved.map((r) => {
              const l = lecturerById(r.lecturerId);
              if (!l) return null;
              return (
                <label key={r.lecturerId} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3">
                  <input type="radio" name="select-lecturer" checked={selected === r.lecturerId} onChange={() => setSelected(r.lecturerId)} className="h-4 w-4 accent-primary" />
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold">{l.name}</div>
                    <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                </label>
              );
            })}
          </div>
          {approved.length > 0 && (
            <button onClick={() => setDialogOpen(true)} disabled={!selected} className="btn-primary mt-4 w-full">
              <UserCheck className="h-4 w-4" /> שיבוץ המרצה
            </button>
          )}
        </div>
      )}
      <ConfirmationSendDialog
        opportunity={opportunity}
        lecturerId={selected}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={() => { reload(); onClose?.(); }}
      />
    </div>
  );
}

export default StageSelected;