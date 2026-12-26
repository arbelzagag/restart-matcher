import { useState, useMemo } from "react";
import OfferedFeeInput from "@/components/admin/OfferedFeeInput";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Send, Mail, MessageCircle, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { lecturerById } from "@/lib/live-data";
import { openWhatsAppBulk, openEmail, personalizeMessage, CHANNEL_LABELS } from "@/lib/summons";
import { upsertInvitation } from "@/lib/invitationService";
import { invitationErrorText } from "@/lib/invitation-errors";

// דיאלוג עריכת הודעת זימון — בחירת ערוץ (מייל/וואטסאפ) בכל שליחה.
// מייל: פותח תיבת דואר עם כל הנמענים. וואטסאפ: פותח WhatsApp לכל מרצה בזה אחר זה עם הודעה מוכנה.
// onSent מקבל מפת תוצאות לפי מזהה מרצה: { [id]: { channel, sendStatus, sentAt } }.
export function InvitationMessageDialog({ opportunity, lecturerIds, open, onClose, onSent }) {
  const [message, setMessage] = useState(() => buildDefaultMessage(opportunity));
  const [channel, setChannel] = useState("email"); // email | whatsapp
  const [offeredFee, setOfferedFee] = useState("");
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState(null); // { perLecturer: [{id, name, success, reason}] }

  const recipients = useMemo(
    () => lecturerIds.map((id) => lecturerById(id)).filter(Boolean),
    [lecturerIds]
  );

  const subject = `בקשת זמינות — הרצאה ב-${opportunity.org || ""}`;

  const handleSend = async () => {
    setSending(true);
    setResults(null);

    const fee = opportunity.isVolunteer ? null : Number(offeredFee) || null;
    const now = new Date().toISOString();

    // קודם בדיקת הזכאות והשמירה — מדיניות השליחה נאכפת בשמירה עצמה.
    // כשהיא חוסמת, לא נשמרת רשומה, מוצגת הסיבה בעברית, ואף ערוץ לא נפתח.
    const saved = [];
    const persistErrors = [];
    for (const l of recipients) {
      try {
        await upsertInvitation(opportunity, l.id, channel, "sent", fee);
        saved.push(l);
      } catch (err) {
        persistErrors.push({ name: l.name, text: invitationErrorText(err) });
      }
    }

    // ורק אחרי שמירה מוצלחת — פתיחת הערוץ.
    const perLecturer = [];
    const tracking = {}; // { [id]: { channel, sendStatus, sentAt } }
    if (saved.length && channel === "email") {
      const result = openEmail(saved, subject, message);
      saved.forEach((l) => {
        const ok = result.ok && !!l.email;
        const reason = !l.email ? "missing_email" : result.reason;
        perLecturer.push({ id: l.id, name: l.name, success: ok, reason });
        tracking[l.id] = { channel: "email", sendStatus: ok ? "sent" : "failed", sentAt: now };
      });
    } else if (saved.length) {
      // WhatsApp — פתיחה לכל מרצה בזה אחר זה.
      await openWhatsAppBulk(saved, message, (l, result) => {
        perLecturer.push({ id: l.id, name: l.name, success: result.ok, reason: result.reason });
        tracking[l.id] = { channel: "whatsapp", sendStatus: result.ok ? "opened" : "failed", sentAt: now };
      });
    }

    setSending(false);
    if (perLecturer.length) setResults({ perLecturer });

    if (persistErrors.length) {
      const all = persistErrors.length === recipients.length;
      toast.error(all ? "בקשת הזמינות לא נשלחה" : `${persistErrors.length} בקשות זמינות לא נשלחו`, {
        description: [...new Set(persistErrors.map((e) => e.text))].slice(0, 3).join(" · "),
      });
    }

    const opened = perLecturer.filter((r) => r.success).length;
    if (opened > 0 && opened === perLecturer.length) {
      toast.success(`${CHANNEL_LABELS[channel]} נפתח ל־${opened} מרצים`, {
        description: "פתיחת ההודעה אינה אישור מסירה — יש לאשר את השליחה בערוץ",
      });
    } else if (opened > 0) {
      toast.info(`${opened} מתוך ${perLecturer.length} — נפתחו`);
    } else if (perLecturer.length) {
      toast.error("פתיחת ערוץ התקשורת נכשלה — בדוק פרטי קשר של המרצים");
    }

    Object.values(tracking).forEach((t) => { t.offeredFee = fee; });
    if (perLecturer.length) onSent?.(tracking);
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
          <DialogTitle className="text-right text-[20px]">עריכת בקשת הזמינות</DialogTitle>
        </DialogHeader>

        {/* בחירת ערוץ שליחה */}
        <div>
          <div className="mb-2 text-[15px] font-bold text-foreground">ערוץ שליחה</div>
          <div className="grid grid-cols-2 gap-2">
            <ChannelOption
              active={channel === "email"}
              onClick={() => setChannel("email")}
              icon={Mail}
              label={CHANNEL_LABELS.email}
              hint="פותח תיבת דואר עם כל הנמענים"
            />
            <ChannelOption
              active={channel === "whatsapp"}
              onClick={() => setChannel("whatsapp")}
              icon={MessageCircle}
              label={CHANNEL_LABELS.whatsapp}
              hint="פותח WhatsApp לכל מרצה בנפרד"
            />
          </div>
        </div>

        {/* נמענים */}
        <div>
          <div className="mb-2 flex items-center gap-2 text-[15px] font-bold text-foreground">
            {channel === "email" ? <Mail className="h-4 w-4 text-primary" /> : <MessageCircle className="h-4 w-4 text-primary" />}
            נמענים ({recipients.length})
          </div>
          <div className="space-y-1.5">
            {recipients.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="text-[14px] font-semibold text-foreground">{l.name}</span>
                <span className="text-[13px] text-muted-foreground">
                  {channel === "email" ? (l.email || "חסר אימייל") : (l.phone || "חסר טלפון")}
                </span>
              </div>
            ))}
          </div>
        </div>

        <OfferedFeeInput value={offeredFee} onChange={setOfferedFee} disabled={opportunity.isVolunteer} />

        {/* גוף ההודעה */}
        <div>
          <div className="mb-2 text-[15px] font-bold text-foreground">גוף ההודעה</div>
          <p className="mb-2 text-[13px] text-muted-foreground">
            הנוסח מולא אוטומטית עם פרטי ההרצאה, השם <code className="rounded bg-muted px-1 text-[12px]">{"{{שם_מרצה}}"}</code> יוחלף בשם כל מרצה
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
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
              {results.perLecturer.every((r) => r.success) ? (
                <><CheckCircle2 className="h-4 w-4 text-green-600" /> השליחה הושלמה</>
              ) : (
                <><AlertCircle className="h-4 w-4 text-amber-600" /> חלק מהשליחות נכשלו</>
              )}
            </div>
            <div className="mt-2 space-y-1">
              {results.perLecturer.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-foreground">{r.name}</span>
                  {r.success ? (
                    <span className="font-semibold text-green-700">נפתח ✓</span>
                  ) : (
                    <span className="font-semibold text-red-600">
                      נכשל — {r.reason === "missing_email" ? "חסר אימייל" : r.reason === "missing_phone" ? "חסר טלפון" : "שגיאה"}
                    </span>
                  )}
                </div>
              ))}
            </div>
            {channel === "whatsapp" && results.perLecturer.some((r) => r.success) && (
              <p className="mt-2 text-[12px] text-muted-foreground">
                WhatsApp נפתח עם ההודעה — ודא שהשליחה הושלמה בתוך WhatsApp
              </p>
            )}
          </div>
        )}

        {/* כפתורי פעולה */}
        <div className="flex gap-2">
          <button onClick={handleClose} disabled={sending} className="btn-ghost flex-1">
            {results ? "סגירה" : "ביטול"}
          </button>
          {!results && (
            <button onClick={handleSend} disabled={sending} className="btn-primary flex-1">
              {sending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> פותח...</>
              ) : (
                <><Send className="h-4 w-4" /> {channel === "email" ? "פתיחת דואר ושליחה" : `פתיחת WhatsApp ל־${recipients.length} מרצים`}</>
              )}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ChannelOption({ active, onClick, icon: Icon, label, hint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-start gap-3 rounded-xl border p-3 text-right transition-colors ${
        active
          ? "border-primary bg-accent/50"
          : "border-border bg-card hover:bg-accent/30"
      }`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
      <div className="min-w-0">
        <div className={`text-[15px] font-bold ${active ? "text-primary" : "text-foreground"}`}>{label}</div>
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      </div>
    </button>
  );
}

function buildDefaultMessage(o) {
  const lines = [
    "שלום {{שם_מרצה}},",
    "",
    "ניר מ-RESTART, יש לי בקשת זמינות להרצאה:",
    "",
    `ארגון: ${o.org || "—"}`,
    ...(o.topic ? [`נושא: ${o.topic}`] : []),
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