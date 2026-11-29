import { useState } from "react";
import { UserCheck, Clock, X, CheckCircle2, Bell } from "lucide-react";
import { toast } from "sonner";
import { ConversationGuide } from "./ConversationGuide";
import { lecturerById } from "@/lib/sample-data";
import { FLOW } from "@/lib/flow";

export function StageWaiting({ opportunity, onClose, onUpdate }) {
  const responses = buildResponses(opportunity);
  const approved = responses.filter((r) => r.status === "approved");
  const pending = responses.filter((r) => r.status === "pending");
  const [selectedLecturer, setSelectedLecturer] = useState(approved[0]?.lecturerId || "");

  const handleSelect = () => {
    if (!selectedLecturer) {
      toast.error("אין מרצה שאישר זמינות עדיין");
      return;
    }
    onUpdate(opportunity.id, { lecturer: selectedLecturer, status: FLOW["ממתין לתשובות"].nextStatus });
    onClose();
  };

  const handleRemind = () => {
    toast.success(`נשלחה תזכורת ל-${pending.length} מרצים שטרם ענו`);
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <div>
        <h3 className="mb-3 text-[16px] font-bold">תשובות מרצים</h3>
        <div className="space-y-2">
          {responses.map((r) => {
            const l = lecturerById(r.lecturerId);
            if (!l) return null;
            const cfg = STATUS_CFG[r.status];
            return (
              <div
                key={r.lecturerId}
                className={`flex items-center gap-3 rounded-lg border p-3 ${cfg.cls}`}
              >
                <cfg.Icon className={`h-5 w-5 ${cfg.color}`} />
                <div className="flex-1">
                  <div className="text-[15px] font-semibold">{l.name}</div>
                  <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                </div>
                {r.status === "approved" && (
                  <input
                    type="radio"
                    name="lecturer"
                    checked={selectedLecturer === r.lecturerId}
                    onChange={() => setSelectedLecturer(r.lecturerId)}
                    className="h-4 w-4 accent-primary"
                  />
                )}
                <span className="text-[13px] font-semibold">{cfg.label}</span>
              </div>
            );
          })}
        </div>
      </div>
      {approved.length === 0 ? (
        <button onClick={handleRemind} className="btn-ghost w-full">
          <Bell className="h-4 w-4" /> שליחת תזכורת למרצים
        </button>
      ) : (
        <button onClick={handleSelect} className="btn-primary w-full">
          <UserCheck className="h-4 w-4" /> בחירת מרצה ומעבר הלאה
        </button>
      )}
    </div>
  );
}

const STATUS_CFG = {
  approved: { Icon: CheckCircle2, color: "text-green-600", label: "אישר זמינות", cls: "border-green-300 bg-green-50/50" },
  declined: { Icon: X, color: "text-red-500", label: "לא זמין", cls: "border-border" },
  pending: { Icon: Clock, color: "text-muted-foreground", label: "ממתין לתשובה", cls: "border-border" },
};

function buildResponses(o) {
  if (o.invited?.length > 0) return o.invited;
  const preferred = o.preferred || [];
  const approvedCount = o.answers?.approved || 0;
  const declinedCount = o.answers?.declined || 0;
  return preferred.map((id, i) => ({
    lecturerId: id,
    status: i < approvedCount ? "approved" : i < approvedCount + declinedCount ? "declined" : "pending",
  }));
}

export default StageWaiting;