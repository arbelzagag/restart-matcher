import { useState, useEffect, useRef } from "react";
import { Check, Loader2 } from "lucide-react";
import { OrderDetailsForm } from "./OrderDetailsForm";
import { ConversationGuide } from "./ConversationGuide";
import { LecturerChecklist } from "./LecturerChecklist";
import { AvailabilitySendPanel } from "./AvailabilitySendPanel";
import { ClientPreferredLecturers } from "./ClientPreferredLecturers";
import { recommendLecturers } from "@/lib/live-data";
import { FLOW, syncAnswers } from "@/lib/flow";
import AutoTextarea from "@/components/AutoTextarea";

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
  const EDITABLE_KEYS = ["org", "contact", "topic", "audience", "date", "time", "participants", "fee"];
  const pickEditable = (o) => EDITABLE_KEYS.reduce((acc, k) => { acc[k] = o[k]; return acc; }, {});
  const savedRef = useRef(pickEditable(opportunity));
  const savedNotesRef = useRef(opportunity.callNotes || "");
  const savedTimerRef = useRef(null);

  const persist = (patch) => {
    onUpdate(opportunity.id, patch);
  };

  const markSaved = () => {
    setSaveStatus("saved");
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 1500);
  };

  // שמירת פרטי ההזמנה — רק השדות הניתנים לעריכה (לא סטטוס/invited/answers).
  useEffect(() => {
    const prev = savedRef.current;
    const cur = pickEditable(details);
    const changed = EDITABLE_KEYS.some((k) => cur[k] !== prev[k]);
    if (!changed) return;
    setSaveStatus("saving");
    const timer = setTimeout(() => {
      persist(cur);
      savedRef.current = cur;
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
    const invited = selectedLecturers.map((id) => ({ lecturerId: id, status: "pending" }));
    onUpdate(opportunity.id, {
      ...pickEditable(details),
      callNotes,
      invited,
      answers: syncAnswers(invited),
      status: FLOW["פרטים אושרו"].nextStatus,
    });
    onClose();
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <ClientPreferredLecturers opportunity={opportunity} />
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
        <AutoTextarea
          value={callNotes}
          onChange={(e) => setCallNotes(e.target.value)}
          className="w-full rounded-lg border border-border p-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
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