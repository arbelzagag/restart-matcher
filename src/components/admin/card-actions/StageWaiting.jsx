import { Bell, CheckCircle2, Clock, X } from "lucide-react";
import { toast } from "sonner";
import { labelOf } from "@/lib/enum-labels";
import { ConversationGuide } from "./ConversationGuide";
import { lecturerById } from "@/lib/live-data";
import { updateInvitationStatus } from "@/lib/invitationService";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { invitationErrorText } from "@/lib/invitation-errors";

export function StageWaiting({ opportunity }) {
  const { reload } = useOpportunityStore();
  const responses = (opportunity.invited || []).filter((r) => r.status !== "cancelled");
  const pending = responses.filter((r) => r.status === "pending");

  // סימון ידני של תשובה בשם המרצה — נשמר בבקשת הזמינות; "זמין" ראשון מעביר אוטומטית לבחירת מרצה.
  const markResponse = async (lecturerId, status) => {
    const r = responses.find((x) => x.lecturerId === lecturerId);
    try {
      await updateInvitationStatus(r.id, status);
      await reload();
    } catch (err) {
      toast.error("עדכון התשובה נכשל", { description: invitationErrorText(err) });
    }
  };

  const handleRemind = () => {
    toast.success(`נשלחה תזכורת ל-${pending.length} מרצים שטרם ענו`);
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <div>
        <h3 className="mb-1 text-[16px] font-bold">תשובות מרצים</h3>
        <p className="mb-3 text-[13px] text-muted-foreground">
          סמן תגובות ידנית — אישור זמינות מעביר אוטומטית לבחירת מרצה
        </p>
        <div className="space-y-2">
          {responses.map((r) => {
            const l = lecturerById(r.lecturerId);
            if (!l) return null;
            const cfg = STATUS_CFG[r.status];
            return (
              <div key={r.lecturerId} className={`rounded-lg border p-3 ${cfg.cls}`}>
                <div className="flex items-center gap-3">
                  <cfg.Icon className={`h-5 w-5 ${cfg.color}`} />
                  <div className="flex-1">
                    <div className="text-[15px] font-semibold">{l.name}</div>
                    <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                  </div>
                  <span className="text-[13px] font-semibold">{cfg.label}</span>
                </div>
                <div className="mt-2 flex gap-2">
                  <StatusBtn
                    active={r.status === "approved"}
                    activeCls="bg-green-600 text-white"
                    idleCls="border border-green-300 text-green-700 hover:bg-green-50"
                    onClick={() => markResponse(r.lecturerId, "approved")}
                  >
                    אישר
                  </StatusBtn>
                  <StatusBtn
                    active={r.status === "declined"}
                    activeCls="bg-red-500 text-white"
                    idleCls="border border-red-300 text-red-600 hover:bg-red-50"
                    onClick={() => markResponse(r.lecturerId, "declined")}
                  >
                    לא זמין
                  </StatusBtn>
                  <StatusBtn
                    active={r.status === "pending"}
                    activeCls="bg-muted-foreground text-white"
                    idleCls="border border-border text-muted-foreground hover:bg-muted/50"
                    onClick={() => markResponse(r.lecturerId, "pending")}
                  >
                    טרם ענה
                  </StatusBtn>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {pending.length > 0 && (
        <button onClick={handleRemind} className="btn-ghost w-full">
          <Bell className="h-4 w-4" /> שליחת תזכורת ל-{pending.length} מרצים
        </button>
      )}
    </div>
  );
}

function StatusBtn({ active, activeCls, idleCls, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-md px-2 py-1.5 text-[13px] font-semibold transition-colors ${
        active ? activeCls : idleCls
      }`}
    >
      {children}
    </button>
  );
}

const STATUS_CFG = {
  approved: { Icon: CheckCircle2, color: "text-green-600", label: labelOf("availability_request_status", "available"), cls: "border-green-300 bg-green-50/50" },
  declined: { Icon: X, color: "text-red-500", label: labelOf("availability_request_status", "unavailable"), cls: "border-border" },
  pending: { Icon: Clock, color: "text-muted-foreground", label: labelOf("availability_request_status", "pending"), cls: "border-border" },
};

export default StageWaiting;