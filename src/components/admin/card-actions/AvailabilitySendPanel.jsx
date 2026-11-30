import { useState, useMemo } from "react";
import OfferedFeeInput from "@/components/admin/OfferedFeeInput";
import { Send, Mail, MessageCircle, Smartphone, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { lecturerById } from "@/lib/live-data";
import { openWhatsAppBulk, openEmail, CHANNEL_LABELS } from "@/lib/summons";
import { upsertInvitation } from "@/lib/invitationService";
import { errorText } from "@/lib/schema/client";

// פאנל שליחת בקשות זמינות רב-ערוצי — מייל / WhatsApp / אפליקציה.
// משמש את דיאלוג „פנייה למרצים” בלוח הבקרה, כדי שאפשר יהיה לשלוח מכאן
// בלי להיכנס לתיק. כל שליחה נרשמת במסד הנתונים (LecturerInvitation),
// כך שהבקשה מופיעה גם בממשק המרצה.
export function AvailabilitySendPanel({ opportunity, lecturerIds, onSent, disabled }) {
  const [message, setMessage] = useState(() => buildDefaultMessage(opportunity));
  const [channel, setChannel] = useState("email");
  const [offeredFee, setOfferedFee] = useState("");
  const [sending, setSending] = useState(false);
  const [results, setResults] = useState(null);

  const recipients = useMemo(
    () => lecturerIds.map((id) => lecturerById(id)).filter(Boolean),
    [lecturerIds]
  );

  const subject = `בקשת זמינות — הרצאה ב-${opportunity.org || ""}`;

  const handleSend = async () => {
    if (recipients.length === 0) {
      toast.error("יש לבחור לפחות מרצה אחד");
      return;
    }
    setSending(true);
    setResults(null);

    const perLecturer = [];
    const tracking = {};
    const now = new Date().toISOString();

    if (channel === "email") {
      const result = openEmail(recipients, subject, message);
      for (const l of recipients) {
        const ok = result.ok && !!l.email;
        const reason = !l.email ? "missing_email" : result.reason;
        perLecturer.push({ id: l.id, name: l.name, success: ok, reason });
        tracking[l.id] = { channel: "email", sendStatus: ok ? "sent" : "failed", sentAt: now };
      }
    } else if (channel === "whatsapp") {
      await openWhatsAppBulk(recipients, message, (l, result) => {
        const ok = result.ok;
        perLecturer.push({ id: l.id, name: l.name, success: ok, reason: result.reason });
        tracking[l.id] = { channel: "whatsapp", sendStatus: ok ? "opened" : "failed", sentAt: now };
      });
    } else {
      // ערוץ אפליקציה — הבקשה נרשמת במסד ומופיעה בממשק המרצה בלבד.
      recipients.forEach((l) => {
        perLecturer.push({ id: l.id, name: l.name, success: true });
        tracking[l.id] = { channel: "app", sendStatus: "sent", sentAt: now };
      });
    }

    // שמירת כל הזימונים במסד הנתונים — לכל ערוץ.
    const persistErrors = [];
    for (const l of recipients) {
      const t = tracking[l.id];
      try {
        await upsertInvitation(opportunity, l.id, t.channel, t.sendStatus, opportunity.isVolunteer ? null : Number(offeredFee) || null);
      } catch (err) {
        persistErrors.push(errorText(err) ? `${l.name}: ${errorText(err)}` : l.id);
      }
    }

    setSending(false);
    setResults({ perLecturer });

    const successCount = perLecturer.filter((r) => r.success).length;
    if (successCount === recipients.length && persistErrors.length === 0) {
      toast.success(`בקשות זמינות נשלחו ל־${successCount} מרצים דרך ${CHANNEL_LABELS[channel] || channel}`);
    } else if (successCount > 0) {
      toast.info(`${successCount} מתוך ${recipients.length} — נשלחו`);
    } else {
      toast.error("השליחה נכשלה — בדוק פרטי קשר של המרצים");
    }
    if (persistErrors.length > 0) {
      toast.error(`${persistErrors.length} זימונים לא נשמרו במסד`, {
        description: persistErrors.filter((e) => e.includes(":")).slice(0, 3).join(" · ") || undefined,
      });
    }

    onSent?.(tracking);
  };

  const reset = () => setResults(null);

  return (
    <div className="space-y-4">
      {/* בחירת ערוץ שליחה */}
      <div>
        <div className="mb-2 text-[15px] font-bold text-foreground">ערוץ שליחה</div>
        <div className="grid grid-cols-3 gap-2">
          <ChannelOption active={channel === "email"} onClick={() => setChannel("email")} icon={Mail} label={CHANNEL_LABELS.email} hint="פותח תיבת דואר" />
          <ChannelOption active={channel === "whatsapp"} onClick={() => setChannel("whatsapp")} icon={MessageCircle} label={CHANNEL_LABELS.whatsapp} hint="פותח לכל מרצה" />
          <ChannelOption active={channel === "app"} onClick={() => setChannel("app")} icon={Smartphone} label="אפליקציה" hint="מופיע אצל המרצה" />
        </div>
      </div>

      {/* נמענים */}
      {recipients.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-[15px] font-bold text-foreground">
            <ChannelIcon channel={channel} />
            נמענים ({recipients.length})
          </div>
          <div className="space-y-1.5">
            {recipients.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="text-[14px] font-semibold text-foreground">{l.name}</span>
                <span className="text-[13px] text-muted-foreground">
                  {channel === "email" ? (l.email || "חסר אימייל") : channel === "whatsapp" ? (l.phone || "חסר טלפון") : "באפליקציה"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <OfferedFeeInput value={offeredFee} onChange={setOfferedFee} disabled={opportunity.isVolunteer} />

      {/* גוף ההודעה — לא רלוונטי לערוץ אפליקציה (המרצה רואה פרטים מובנים) */}
      {channel !== "app" && (
        <div>
          <div className="mb-2 text-[15px] font-bold text-foreground">גוף ההודעה</div>
          <p className="mb-2 text-[13px] text-muted-foreground">
            הנוסח מולא אוטומטית עם פרטי ההרצאה. השם <code className="rounded bg-muted px-1 text-[12px]">{"{{שם_מרצה}}"}</code> יוחלף בשם כל מרצה.
          </p>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={sending || disabled}
            className="w-full rounded-lg border border-border p-3 text-[14px] leading-relaxed min-h-[180px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      )}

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
                  <span className="font-semibold text-green-700">
                    {channel === "email" ? "נשלח ✓" : channel === "whatsapp" ? "נפתח ✓" : "נרשם ✓"}
                  </span>
                ) : (
                  <span className="font-semibold text-red-600">
                    נכשל — {r.reason === "missing_email" ? "חסר אימייל" : r.reason === "missing_phone" ? "חסר טלפון" : "שגיאה"}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* כפתור שליחה */}
      {!results && (
        <button onClick={handleSend} disabled={sending || disabled || recipients.length === 0} className="btn-primary w-full">
          {sending ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> שולח...</>
          ) : (
            <><Send className="h-4 w-4" /> {sendLabel(channel, recipients.length)}</>
          )}
        </button>
      )}
      {results && (
        <button onClick={reset} className="btn-ghost w-full">שליחה נוספת</button>
      )}
    </div>
  );
}

function sendLabel(channel, count) {
  if (channel === "email") return "פתיחת דואר ושליחה";
  if (channel === "whatsapp") return `פתיחת WhatsApp ל־${count} מרצים`;
  return `שליחת בקשה באפליקציה ל־${count} מרצים`;
}

function ChannelIcon({ channel }) {
  if (channel === "email") return <Mail className="h-4 w-4 text-primary" />;
  if (channel === "whatsapp") return <MessageCircle className="h-4 w-4 text-primary" />;
  return <Smartphone className="h-4 w-4 text-primary" />;
}

function ChannelOption({ active, onClick, icon: Icon, label, hint }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-start gap-2 rounded-xl border p-3 text-right transition-colors ${
        active ? "border-primary bg-accent/50" : "border-border bg-card hover:bg-accent/30"
      }`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
      <div className="min-w-0">
        <div className={`text-[14px] font-bold ${active ? "text-primary" : "text-foreground"}`}>{label}</div>
        <div className="text-[12px] text-muted-foreground">{hint}</div>
      </div>
    </button>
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
  lines.push("", "תוכל/י לאשר זמינות לתאריך?", "", "תודה,", "ניר — RESTART");
  return lines.join("\n");
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default AvailabilitySendPanel;