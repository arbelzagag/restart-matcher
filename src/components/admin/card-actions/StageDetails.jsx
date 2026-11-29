import { useState, useEffect, useRef } from "react";
import { Check, Loader2 } from "lucide-react";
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

  // שמירה אוטומטית — דבאונס 800ms אחרי הפסקת עריכה.
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | saved
  const savedRef = useRef({ ...opportunity });
  const savedNotesRef = useRef(opportunity.callNotes || "");
  const dirtyRef = useRef(false);
  const savedTimerRef = useRef(null);

  const persist = (patch) => {
    onUpdate(opportunity.id, patch);
  };

  const markSaved = () => {
    setSaveStatus("saved");
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 1500);
  };

  // שמירת פרטי ההזמנה.
  useEffect(() => {
    const prev = savedRef.current;
    const changed = Object.keys(details).some((k) => details[k] !== prev[k]);
    if (!changed) return;
    dirtyRef.current = true;
    setSaveStatus("saving");
    const timer = setTimeout(() => {
      persist({ ...details });
      savedRef.current = { ...details };
      dirtyRef.current = false;
      markSaved();
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [details]);

  // שמירת תיעוד שיחה.
  useEffect(() => {
    if (callNotes === savedNotesRef.current) return;
    setSaveStatus("saving");
    const timer = setTimeout(() => {
      persist({ callNotes });
      savedNotesRef.current = callNotes;
      markSaved();
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callNotes]);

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
        <h3 className="mb-3 flex items-center gap-2 text-[16px] font-bold text-foreground">
          פרטי ההזמנה
          <SaveIndicator status={saveStatus} />
        </h3>
        <OrderDetailsForm details={details} onChange={setDetails} />
      </div>
      <div>
        <h3 className="mb-2 flex items-center gap-2 text-[16px] font-bold text-foreground">
          תיעוד שיחה
          <SaveIndicator status={saveStatus} />
        </h3>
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

function SaveIndicator({ status }) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] font-normal text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> שומר...
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1 text-[12px] font-normal text-green-600">
        <Check className="h-3.5 w-3.5" /> נשמר
      </span>
    );
  }
  return (
    <span className="text-[12px] font-normal text-muted-foreground">נשמר אוטומטית</span>
  );
}

export default StageDetails;