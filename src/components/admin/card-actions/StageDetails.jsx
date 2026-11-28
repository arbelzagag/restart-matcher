import { useState } from "react";
import { Send, Mail } from "lucide-react";
import { toast } from "sonner";
import { OrderDetailsForm } from "./OrderDetailsForm";
import { ConversationGuide } from "./ConversationGuide";
import { LecturerChecklist } from "./LecturerChecklist";
import { recommendLecturers } from "@/lib/sample-data";
import { sendAvailabilityEmails } from "@/lib/emailSend";

export function StageDetails({ opportunity, onClose, onUpdate }) {
  const [details, setDetails] = useState({ ...opportunity });
  const [callNotes, setCallNotes] = useState(opportunity.callNotes || "");
  const allLecturers = [
    ...new Set([
      ...(details.preferred || []),
      ...recommendLecturers(opportunity).map((l) => l.id),
    ]),
  ];
  const [selectedLecturers, setSelectedLecturers] = useState(details.preferred || []);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (selectedLecturers.length === 0) {
      toast.error("יש לבחור לפחות מרצה אחד");
      return;
    }
    setSending(true);
    const result = await sendAvailabilityEmails(details, selectedLecturers);
    setSending(false);
    if (result.success) {
      onUpdate(opportunity.id, {
        ...details,
        callNotes,
        invited: selectedLecturers.map((id) => ({ lecturerId: id, status: "pending" })),
        status: "ממתין לתשובות",
      });
      onClose();
    }
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <div>
        <h3 className="mb-3 text-[16px] font-bold">פרטי ההזמנה</h3>
        <OrderDetailsForm details={details} onChange={setDetails} />
      </div>
      <div>
        <h3 className="mb-2 text-[16px] font-bold">תיעוד שיחה</h3>
        <textarea
          value={callNotes}
          onChange={(e) => setCallNotes(e.target.value)}
          className="w-full rounded-lg border border-border p-3 text-[15px] min-h-[60px] focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div>
        <h3 className="mb-2 text-[16px] font-bold">בחירת מרצים לבדיקת זמינות</h3>
        <LecturerChecklist
          lecturerIds={allLecturers}
          selectedIds={selectedLecturers}
          onChange={setSelectedLecturers}
        />
      </div>
      <div className="rounded-lg bg-accent/50 p-3">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-accent-foreground">
          <Mail className="h-4 w-4" />
          תישלח אימייל ל-{selectedLecturers.length} מרצים עם פרטי ההרצאה ובקשת אישור זמינות
        </div>
      </div>
      <button onClick={handleSend} disabled={sending} className="btn-primary w-full">
        <Send className="h-4 w-4" />
        {sending ? "שולח..." : "שליחת בקשות זמינות"}
      </button>
    </div>
  );
}

export default StageDetails;