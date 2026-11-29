import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Save, ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { OrderDetailsForm } from "./OrderDetailsForm";
import { ConversationGuide } from "./ConversationGuide";
import { LecturerSummonsButton } from "./LecturerSummonsButton";
import { recommendLecturers } from "@/lib/sample-data";

export function StageNew({ opportunity, onClose, onUpdate }) {
  const [details, setDetails] = useState({ ...opportunity });
  const [callNotes, setCallNotes] = useState(opportunity.callNotes || "");
  const recommendations = recommendLecturers(opportunity);
  const hasFullDetails = details.date && details.time && (details.preferred?.length > 0);
  const savedNotesRef = useRef(opportunity.callNotes || "");

  // שמירה אוטומטית של תיעוד שיחה — דבאונס 800ms אחרי הפסקת הקלדה.
  useEffect(() => {
    if (callNotes === savedNotesRef.current) return;
    const timer = setTimeout(() => {
      onUpdate(opportunity.id, { callNotes });
      savedNotesRef.current = callNotes;
    }, 800);
    return () => clearTimeout(timer);
  }, [callNotes, opportunity.id, onUpdate]);

  // שמירת פרטי פנייה בלבד — ללא העברת שלב.
  const handleSaveDetails = () => {
    onUpdate(opportunity.id, { ...details, callNotes });
    toast.success("פרטים נשמרו");
  };

  // שמירה ומעבר לשלב הבא.
  const handleAdvance = () => {
    onUpdate(opportunity.id, {
      ...details,
      callNotes,
      status: "פרטים אושרו",
    });
    onClose();
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <div>
        <h3 className="mb-3 text-[16px] font-bold text-foreground">פרטי הפנייה</h3>
        <OrderDetailsForm details={details} onChange={setDetails} />
        <button onClick={handleSaveDetails} className="btn-secondary mt-3 w-full">
          <Save className="h-4 w-4" /> שמירת פרטים
        </button>
      </div>
      <div>
        <h3 className="mb-2 text-[16px] font-bold text-foreground">
          תיעוד שיחה
          <span className="mr-2 text-[12px] font-normal text-muted-foreground">נשמר אוטומטית</span>
        </h3>
        <textarea
          value={callNotes}
          onChange={(e) => setCallNotes(e.target.value)}
          placeholder="סיכום השיחה עם הלקוח — פרטים נוספים, מחיר, הערות..."
          className="w-full rounded-lg border border-border p-3 text-[15px] min-h-[80px] focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      {!hasFullDetails && recommendations.length > 0 && (
        <div>
          <h3 className="mb-2 text-[16px] font-bold text-foreground">מרצים מומלצים לשיחה</h3>
          <p className="mb-2 text-[14px] text-muted-foreground">חסרים פרטי מרצה/תאריך — הצע מרצים אלו בשיחה עם הלקוח:</p>
          <div className="space-y-2">
            {recommendations.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="flex flex-col gap-1">
                  <Link
                    to="/lecturers/$lecturerId"
                    params={{ lecturerId: l.id }}
                    className="inline-flex items-center gap-1 text-[15px] font-semibold text-primary transition-colors hover:underline"
                  >
                    {l.name}
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Link>
                  <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-[13px] text-muted-foreground">{l.lecturesDone} הרצאות</div>
                  <LecturerSummonsButton opportunity={opportunity} lecturer={l} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <button onClick={handleAdvance} className="btn-primary w-full">
        <Save className="h-4 w-4" /> שמירה ומעבר הלאה
      </button>
    </div>
  );
}

export default StageNew;