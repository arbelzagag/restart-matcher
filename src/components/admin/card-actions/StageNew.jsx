import { useState } from "react";
import { Save } from "lucide-react";
import { OrderDetailsForm } from "./OrderDetailsForm";
import { ConversationGuide } from "./ConversationGuide";
import { recommendLecturers } from "@/lib/sample-data";

export function StageNew({ opportunity, onClose, onUpdate }) {
  const [details, setDetails] = useState({ ...opportunity });
  const [callNotes, setCallNotes] = useState(opportunity.callNotes || "");
  const recommendations = recommendLecturers(opportunity);
  const hasFullDetails = details.date && details.time && (details.preferred?.length > 0);

  const handleSave = () => {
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
      </div>
      <div>
        <h3 className="mb-2 text-[16px] font-bold text-foreground">תיעוד שיחה</h3>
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
                <div>
                  <div className="text-[15px] font-semibold">{l.name}</div>
                  <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                </div>
                <div className="text-[13px] text-muted-foreground">{l.lecturesDone} הרצאות</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <button onClick={handleSave} className="btn-primary w-full">
        <Save className="h-4 w-4" /> שמירת פרטים ומעבר הלאה
      </button>
    </div>
  );
}

export default StageNew;