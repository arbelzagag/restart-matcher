import { useState } from "react";
import { Send, Mail, Users, UserCheck, CheckCircle2 } from "lucide-react";
import { ConversationGuide } from "./ConversationGuide";
import { lecturerById } from "@/lib/sample-data";
import { sendConfirmationEmails } from "@/lib/emailSend";
import { FLOW } from "@/lib/flow";

export function StageSelected({ opportunity, onClose, onUpdate }) {
  const lecturer = lecturerById(opportunity.lecturer);
  const approved = (opportunity.invited || []).filter((r) => r.status === "approved");
  const [selectedLecturer, setSelectedLecturer] = useState(
    opportunity.lecturer || approved[0]?.lecturerId || ""
  );
  const [sending, setSending] = useState(false);

  // שלב א: בחירת מרצה מתוך המאשרים — המעבר האוטומטי הביא לכאן בלי מרצה נבחר.
  if (!opportunity.lecturer) {
    const handleChoose = () => {
      if (!selectedLecturer) return;
      onUpdate(opportunity.id, { lecturer: selectedLecturer });
    };
    const approvedCount = approved.length || opportunity.answers?.approved || 0;
    return (
      <div className="space-y-5">
        <ConversationGuide opportunity={opportunity} />
        <div>
          <h3 className="mb-1 text-[16px] font-bold">בחירת מרצה מתוך המאשרים</h3>
          <p className="mb-3 text-[13px] text-muted-foreground">
            {approvedCount} מרצים אישרו זמינות — בחר אחד לסגירת השיבוץ
          </p>
          <div className="space-y-2">
            {approved.length === 0 ? (
              <p className="text-[14px] text-muted-foreground">אין עדיין מרצים שאישרו זמינות</p>
            ) : (
              approved.map((r) => {
                const l = lecturerById(r.lecturerId);
                if (!l) return null;
                return (
                  <div
                    key={r.lecturerId}
                    className="flex items-center gap-3 rounded-lg border border-border p-3"
                  >
                    <input
                      type="radio"
                      name="select-lecturer"
                      checked={selectedLecturer === r.lecturerId}
                      onChange={() => setSelectedLecturer(r.lecturerId)}
                      className="h-4 w-4 accent-primary"
                    />
                    <div className="flex-1">
                      <div className="text-[15px] font-semibold">{l.name}</div>
                      <div className="text-[13px] text-muted-foreground">{l.topics.join(" · ")}</div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  </div>
                );
              })
            )}
          </div>
        </div>
        <button onClick={handleChoose} disabled={!selectedLecturer} className="btn-primary w-full">
          <UserCheck className="h-4 w-4" /> בחירת מרצה
        </button>
      </div>
    );
  }

  // שלב ב: שליחת פרטים ואישור למרצה הנבחר וללקוח.
  const others = (opportunity.invited || []).filter((r) => r.lecturerId !== opportunity.lecturer);

  const handleSend = async () => {
    setSending(true);
    const result = await sendConfirmationEmails(opportunity);
    setSending(false);
    if (result.success) {
      onUpdate(opportunity.id, { status: FLOW["מרצה נבחר"].nextStatus });
      onClose();
    }
  };

  return (
    <div className="space-y-5">
      <ConversationGuide opportunity={opportunity} />
      <div className="rounded-lg border border-border p-4">
        <div className="text-[14px] text-muted-foreground">המרצה הנבחר</div>
        <div className="text-[18px] font-bold">{lecturer?.name}</div>
        <div className="text-[14px] text-muted-foreground">{lecturer?.topics.join(" · ")}</div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[15px] font-bold">אימיילים שיישלחו:</div>
        <EmailRow icon={Mail} num="1" title="למרצה הנבחר — אישור ופרטי ההרצאה" detail={lecturer?.email} />
        <EmailRow icon={Mail} num="2" title="ללקוח — אישור הזמנה ופרטי המרצה" />
        {others.length > 0 && (
          <EmailRow icon={Users} num="3" title={`ל-${others.length} מרצים נוספים — עדכון שההרצאה אינה רלוונטית`} muted />
        )}
      </div>
      <button onClick={handleSend} disabled={sending} className="btn-primary w-full">
        <Send className="h-4 w-4" />
        {sending ? "שולח..." : "שליחת פרטים ואישור הזמנה"}
      </button>
    </div>
  );
}

function EmailRow({ icon: Icon, num, title, detail, muted }) {
  return (
    <div className={`rounded-lg p-3 ${muted ? "bg-muted/50" : "bg-accent/50"}`}>
      <div className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-muted-foreground">{num}.</span> {title}
      </div>
      {detail && <div className="mt-1 pr-6 text-[13px] text-muted-foreground">{detail}</div>}
    </div>
  );
}

export default StageSelected;