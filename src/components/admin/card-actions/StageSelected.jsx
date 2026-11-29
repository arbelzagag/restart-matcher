import { useState } from "react";
import { Send, Mail, Users } from "lucide-react";
import { toast } from "sonner";
import { ConversationGuide } from "./ConversationGuide";
import { lecturerById } from "@/lib/sample-data";
import { sendConfirmationEmails } from "@/lib/emailSend";
import { FLOW } from "@/lib/flow";

export function StageSelected({ opportunity, onClose, onUpdate }) {
  const lecturer = lecturerById(opportunity.lecturer);
  const others = (opportunity.invited || []).filter((r) => r.lecturerId !== opportunity.lecturer);
  const [sending, setSending] = useState(false);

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
      <button onClick={handleSend} disabled={sending || !opportunity.lecturer} className="btn-primary w-full">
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