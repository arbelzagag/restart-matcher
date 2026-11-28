import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Send, Mail, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { lecturerById } from "@/lib/sample-data";
import { sendAvailabilityEmails } from "@/lib/emailSend";

// דיאלוג עריכת הודעת זימון — נוסח ניתן לעריכה עם פרטי ההרצאה ושם המרצה מולא כברירת מחדל.
// תוכנן לאפשר הוספת ערוץ WhatsApp Business בעתיד.
export function InvitationMessageDialog({ opportunity, lecturerIds, open, onClose, onSent }) {
  const [message, setMessage] = useState(() => buildDefaultMessage(opportunity));
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState(null); // { success, perLecturer: [{id, name, success, reason}] }

  const recipients = useMemo(
    () => lecturerIds.map((id) => lecturerById(id)).filter(Boolean),
    [lecturerIds]
  );

  const handleSend = async () => {
    setSending(true);
    setResults(null);
    // נקודת השליחה — כרגע אימייל. בעתיד: יתווסף ערוץ WhatsApp Business.
    const result = await sendAvailabilityEmails(opportunity, lecturerIds, message);
    setSending(false);

    if (result.success) {
      const perLecturer = recipients.map((l) => ({
        id: l.id,
        name: l.name,
        success: true,
      }));
      setResults({ success: true, perLecturer });
      toast.success(`זימונים נשלחו ל־${recipients.length} מרצים`);
      onSent?.();
    } else {
      const perLecturer = recipients.map((l) => ({
        id: l.id,
        name: l.name,
        success: false,
        reason: result.reason || "שגיאה בשליחה",
      }));
      setResults({ success: false, perLecturer });
    }
  };

  const handleClose = () => {
    if (sending) return;
    setResults(null);
    onClose?.();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-[640px] max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right text-[20px]">עריכת הודעת זימון</DialogTitle>
        </DialogHeader>

        {/* נמענים */}
        <div>
          <div className="mb-2 flex items-center gap-2 text-[15px] font-bold text-foreground">
            <Mail className="h-4 w-4 text-primary" />
            נמענים ({recipients.length})
          </div>
          <div className="space-y-1.5">
            {recipients.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="text-[14px] font-semibold text-foreground">{l.name}</span>
                <span className="text-[13px] text-muted-foreground">{l.email}</span>
              </div>
            ))}
          </div>
        </div>

        {/* גוף ההודעה */}
        <div>
          <div className="mb-2 text-[15px] font-bold text-foreground">גוף ההודעה</div>
          <p className="mb-2 text-[13px] text-muted-foreground">
            הנוסח מולא אוטומטית עם פרטי ההרצאה ושם המרצה. ניתן לערוך לפני שליחה. השם <code className="rounded bg-muted px-1 text-[12px]">{"{{שם_מרצה}}"}</code> יוחלף אוטומטית בשם כל מרצה.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={sending}
            className="w-full rounded-lg border border-border p-3 text-[14px] leading-relaxed min-h-[220px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* תוצאות שליחה */}
        {results && (
          <div className={`rounded-xl border p-3 ${results.success ? "border-green-200 bg-green-50/60" : "border-red-200 bg-red-50/60"}`}>
            <div className="flex items-center gap-2 text-[14px] font-bold">
              {results.success ? (
                <><CheckCircle2 className="h-4 w-4 text-green-600" /> השליחה הצליחה</>
              ) : (
                <><AlertCircle className="h-4 w-4 text-red-600" /> השליחה נכשלה</>
              )}
            </div>
            <div className="mt-2 space-y-1">
              {results.perLecturer.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-foreground">{r.name}</span>
                  {r.success ? (
                    <span className="font-semibold text-green-700">נשלח ✓</span>
                  ) : (
                    <span className="font-semibold text-red-600">נכשל — {r.reason}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* כפתורי פעולה */}
        <div className="flex gap-2">
          <button onClick={handleClose} disabled={sending} className="btn-ghost flex-1">
            {results?.success ? "סגירה" : "ביטול"}
          </button>
          {!results?.success && (
            <button onClick={handleSend} disabled={sending} className="btn-primary flex-1">
              {sending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> שולח...</>
              ) : (
                <><Send className="h-4 w-4" /> שליחת {recipients.length} זימונים</>
              )}
            </button>
          )}
        </div>

        {/* כאשר השליחה נכשלה (למשל בסניף ללא פונקציית שרת) — אפשר לסמן כנשלח ולהמשיך */}
        {results && !results.success && (
          <button
            onClick={() => { onSent?.(); }}
            className="w-full rounded-xl border border-primary/30 bg-accent/30 py-2.5 text-[15px] font-semibold text-primary transition-colors hover:bg-accent/50"
          >
            סמן כנשלח והמשך לשלב הבא
          </button>
        )}
      </DialogContent>
    </Dialog>
  );
}

function buildDefaultMessage(o) {
  const lines = [
    "שלום {{שם_מרצה}},",
    "",
    "ניר מ-RESTART. יש לי בקשת זמינות להרצאה:",
    "",
    `ארגון: ${o.org || "—"}`,
    `נושא: ${o.topic || "—"}`,
    `תאריך: ${formatDate(o.date)}`,
    `שעה: ${o.time || "—"}`,
    `משתתפים: ${o.participants || "—"}`,
  ];
  if (o.audience) lines.push(`קהל: ${o.audience}`);
  lines.push(
    "",
    "תוכל/י לאשר זמינות לתאריך?",
    "",
    "תודה,",
    "ניר — RESTART"
  );
  return lines.join("\n");
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default InvitationMessageDialog;