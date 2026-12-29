import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { sendClientConfirmation } from "@/lib/assignment-message-fns";
import ChannelRow, { SendButton } from "./ChannelRow";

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

  const title = "אישור שיבוץ ללקוח";
  if (sentTo) return <ChannelRow title={title} detail={`${sentTo}, נרשם בתיעוד הקשר עם הלקוח`} status={<span className="text-[12px] font-medium text-signal-ok">✓ נשלח</span>} />;
  if (!email.to) return <ChannelRow title={title} detail="ללקוח אין כתובת מייל — אפשר להוסיף בפרטי הלקוח" status={<span className="text-[12px] text-muted-foreground">לא זמין</span>} />;
  return (
    <>
      <ChannelRow
        title={title}
        detail={`ללקוח, במייל: ${email.to}`}
        preview={<><div className="font-medium">{subject}</div><p className="mt-1 whitespace-pre-line">{body}</p></>}
        edit={<>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} aria-label="נושא המייל ללקוח"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-medium focus:border-primary focus:outline-none" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} maxLength={4000} aria-label="תוכן המייל ללקוח"
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none" />
        </>}
        action={<SendButton onClick={onSend} disabled={busy || !subject.trim() || !body.trim()}>{busy ? "שולח…" : "שליחה"}</SendButton>}
      />
      {error && <p role="alert" className="pb-2 text-[13px] font-semibold text-destructive">{error}</p>}
    </>
  );
}