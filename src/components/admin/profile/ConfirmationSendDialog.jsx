import { useState } from "react";
import { Send, Loader2, CheckCircle2, AlertCircle, Mail, User, Calendar, Users } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { lecturerById } from "@/lib/sample-data";
import { sendConfirmationEmails } from "@/lib/emailSend";

// חלונית אישור ושליחה — נפתחת מיד אחרי בחירת מרצה, מציגה סיכום ושולחת אישור למרצה וללקוח.
// מתקדמת לסטטוס «אושרה» רק לאחר שליחה מוצלחת.
export function ConfirmationSendDialog({ opportunity, lecturerId, open, onClose, onConfirm }) {
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const lecturer = lecturerId ? lecturerById(lecturerId) : null;

  if (!lecturer) return null;

  const handleSend = async () => {
    setSending(true);
    setResult(null);
    const res = await sendConfirmationEmails({ ...opportunity, lecturer: lecturerId });
    setSending(false);
    setResult(res);
    if (res?.success) {
      onConfirm?.();
    }
  };

  const handleManualConfirm = () => {
    onConfirm?.();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose?.()}>
      <DialogContent className="max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-[20px] font-bold text-foreground">אישור ושליחת הזמנה</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* סיכום המרצה */}
          <div className="rounded-xl border border-green-200 bg-green-50/50 p-3">
            <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-green-700">
              <User className="h-4 w-4" /> המרצה הנבחר
            </div>
            <div className="text-[16px] font-bold text-foreground">{lecturer.name}</div>
            <div className="text-[14px] text-muted-foreground">{lecturer.email} · {lecturer.phone}</div>
            <div className="mt-1 text-[13px] text-muted-foreground">{lecturer.topics.join(" · ")}</div>
          </div>

          {/* סיכום הלקוח */}
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-foreground">
              <Mail className="h-4 w-4 text-primary" /> הלקוח
            </div>
            <div className="text-[16px] font-bold text-foreground">{opportunity.contact}</div>
            <div className="text-[14px] text-muted-foreground">{opportunity.org}</div>
          </div>

          {/* פרטי ההרצאה */}
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="mb-2 flex items-center gap-2 text-[14px] font-bold text-foreground">
              <Calendar className="h-4 w-4 text-primary" /> פרטי ההרצאה
            </div>
            <div className="space-y-1 text-[14px]">
              {opportunity.topic && <div><span className="text-muted-foreground">נושא: </span><span className="font-medium text-foreground">{opportunity.topic}</span></div>}
              {opportunity.date && <div><span className="text-muted-foreground">תאריך: </span><span className="font-medium text-foreground">{opportunity.date}</span></div>}
              {opportunity.time && <div><span className="text-muted-foreground">שעה: </span><span className="font-medium text-foreground">{opportunity.time}</span></div>}
              {opportunity.participants && <div><span className="text-muted-foreground">משתתפים: </span><span className="font-medium text-foreground">{opportunity.participants}</span></div>}
              {opportunity.fee != null && opportunity.fee !== 0 && <div><span className="text-muted-foreground">מחיר: </span><span className="font-medium text-foreground">₪{opportunity.fee}</span></div>}
            </div>
          </div>
        </div>

        {/* הודעת שגיאה / הצלחה */}
        {result && !result.success && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-[14px] font-semibold text-amber-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            השליחה לא הצליחה — ניתן לסמן כנשלח ידנית או לנסות שוב.
          </div>
        )}

        {/* כפתורי פעולה */}
        <div className="flex gap-2 pt-2">
          <button onClick={onClose} disabled={sending} className="btn-ghost flex-1">
            ביטול
          </button>
          {result && !result.success ? (
            <button onClick={handleManualConfirm} className="btn-primary flex-1">
              <CheckCircle2 className="h-4 w-4" /> סמן כנשלח והמשך
            </button>
          ) : (
            <button onClick={handleSend} disabled={sending} className="btn-primary flex-1">
              {sending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> שולח...</>
              ) : (
                <><Send className="h-4 w-4" /> אישור ושליחה</>
              )}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ConfirmationSendDialog;