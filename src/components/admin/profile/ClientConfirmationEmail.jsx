import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { sendClientConfirmation } from "@/lib/assignment-message-fns";

// אישור השיבוץ ללקוח — ניר רואה בדיוק מה יישלח, יכול לערוך, ושולח בלחיצה. לא נשלח אוטומטית.
export default function ClientConfirmationEmail({ opportunityId, email }) {
  const send = useServerFn(sendClientConfirmation);
  const [subject, setSubject] = useState(email.subject);
  const [body, setBody] = useState(email.body);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");

  const onSend = async () => {
    setBusy(true);
    setError("");
    const res = await send({ data: { opportunityId, subject, body } }).catch(() => null);
    setBusy(false);
    if (res?.ok) setSentTo(res.to);
    else setError(Object.values(res?.errors || {})[0] || "המייל לא נשלח — נסו שוב");
  };

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
        <Mail className="h-4 w-4 text-primary" /> אישור שיבוץ ללקוח
        <span className="mr-auto text-[12px] font-medium text-muted-foreground">{email.to || "אין כתובת מייל ללקוח"}</span>
      </div>
      {sentTo ? (
        <p className="mt-2 flex items-center gap-2 rounded-lg bg-green-50 p-2.5 text-[13px] font-semibold text-green-700">
          <CheckCircle2 className="h-4 w-4" /> האישור נשלח ל-{sentTo} ונרשם בתיעוד הקשר עם הלקוח
        </p>
      ) : email.to ? (
        <div className="mt-2 space-y-2">
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} aria-label="נושא המייל ללקוח"
            className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-[13px] font-semibold focus:border-primary focus:outline-none" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} maxLength={4000} aria-label="תוכן המייל ללקוח"
            className="w-full resize-y rounded-lg border border-border bg-background/60 px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none" />
          {error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>}
          <button type="button" onClick={onSend} disabled={busy || !subject.trim() || !body.trim()} className="btn-secondary h-9 w-full text-[14px]">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} שליחה ללקוח
          </button>
        </div>
      ) : (
        <p className="mt-1 pr-6 text-[13px] text-muted-foreground">ללקוח אין כתובת מייל — אפשר להוסיף אותה בפרטי הלקוח ולשלוח מתיק הפנייה</p>
      )}
    </div>
  );
}
