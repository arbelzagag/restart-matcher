import { useState } from "react";
import { OrderDetailsForm } from "./OrderDetailsForm";
import { ConversationGuide } from "./ConversationGuide";
import { LecturerChecklist } from "./LecturerChecklist";
import { AvailabilitySendPanel } from "./AvailabilitySendPanel";
import { recommendLecturers } from "@/lib/sample-data";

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

  const handleSent = () => {
    onUpdate(opportunity.id, {
      ...details,
      callNotes,
      invited: selectedLecturers.map((id) => ({ lecturerId: id, status: "pending" })),
      status: "ממתין לתשובות",
    });
    onClose();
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
      <div>
        <h3 className="mb-3 text-[16px] font-bold">שליחת בקשות זמינות</h3>
        {selectedLecturers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-[14px] text-muted-foreground">
            בחר לפחות מרצה אחד למעלה כדי לשלוח בקשת זמינות.
          </p>
        ) : (
          <AvailabilitySendPanel
            opportunity={details}
            lecturerIds={selectedLecturers}
            onSent={handleSent}
          />
        )}
      </div>
    </div>
  );
}

export default StageDetails;