import { CheckCircle2, AlertCircle } from "lucide-react";
import { ConversationGuide } from "./ConversationGuide";
import { lecturerById } from "@/lib/live-data";
import { FLOW } from "@/lib/flow";

export function StageConfirmed({ opportunity, onClose, onUpdate }) {
  const lecturer = lecturerById(opportunity.lecturer);

  const handleMark = () => {
    onUpdate(opportunity.id, { status: FLOW["אושרה"].nextStatus, executionDate: opportunity.date });
    onClose();
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
        <div className="flex items-center gap-2 text-[15px] font-semibold text-yellow-800">
          <AlertCircle className="h-5 w-5" />
          מתעדים ביצוע רק אחרי שההרצאה התקיימה בפועל
        </div>
        <div className="mt-1 text-[14px] text-yellow-700">
          לא לפי התאריך בלבד. הרצאה שבוטלה או לא התקיימה לא מתעדים כאן.
        </div>
      </div>
      <div className="rounded-lg border border-border p-4 space-y-2">
        <Row label="ארגון" value={opportunity.org} />
        <Row label="מרצה משובץ" value={lecturer?.name} />
        <Row label="מיקום" value={opportunity.location} />
        <Row label="תאריך" value={formatDate(opportunity.date)} />
        <Row label="שעה" value={opportunity.time} />
        <Row label="מחיר" value={opportunity.fee ? `${opportunity.fee}₪` : null} />
      </div>
      <button onClick={handleMark} className="btn-primary w-full">
        <CheckCircle2 className="h-4 w-4" /> ההרצאה התקיימה
      </button>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between text-[15px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value || "—"}</span>
    </div>
  );
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default StageConfirmed;