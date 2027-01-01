import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { getAssignmentEmailTemplate, saveAssignmentEmailTemplate, sendAssignmentInvite } from "@/lib/assignment-message-fns";
import { ASSIGN_VARS, DEFAULT_EMAIL_SUBJECT, DEFAULT_EMAIL_BODY, fillTemplate } from "@/lib/assignment-template";
import ChannelRow, { SendButton } from "./ChannelRow";

// הקישור מגיע מהשרת כנתיב יחסי — משלימים את כתובת האפליקציה לתצוגה.
export const withOrigin = (values) =>
  values?.["קישור"]?.startsWith("/") && typeof window !== "undefined" ? { ...values, "קישור": window.location.origin + values["קישור"] } : values;
const errOf = (res, fallback) => Object.values(res?.errors || {})[0] || fallback;

// זימון ליומן למרצה (מייל): שורה אחת; תצוגה ועריכת התבנית נפתחות בלחיצה, והשליחה בלחיצה אחת עם הנוסח הרגיל.
export default function LecturerInviteEmail({ opportunityId, lecturer, values: raw }) {
  const values = withOrigin(raw);
  const load = useServerFn(getAssignmentEmailTemplate);
  const saveTpl = useServerFn(saveAssignmentEmailTemplate);
  const send = useServerFn(sendAssignmentInvite);
  const [tpl, setTpl] = useState(null);
  const [busy, setBusy] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const bodyRef = useRef(null);

  useEffect(() => { load().then(setTpl); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const insert = (key) => {
    const el = bodyRef.current;
    const token = `{{${key}}}`;
    const s = el?.selectionStart ?? tpl.body.length;
    const e = el?.selectionEnd ?? tpl.body.length;
    setTpl((t) => ({ ...t, body: t.body.slice(0, s) + token + t.body.slice(e) }));
  };
  const onSave = async () => {
    setBusy("save");
    await saveTpl({ data: tpl }).then(() => toast.success("התבנית נשמרה")).catch(() => toast.error("התבנית לא נשמרה"));
    setBusy("");
  };
  const onSend = async () => {
    setBusy("send");
    setError("");
    const res = await send({ data: { opportunityId, ...tpl, origin: window.location.origin } }).catch(() => null);
    setBusy("");
    if (res?.ok) setSentTo(res.to);
    else {
      const msg = errOf(res, "המייל לא נשלח — נסו שוב");
      setError(msg);
      toast.error(msg);
    }
  };

  const title = "זימון ליומן";
  if (!tpl) return <ChannelRow title={title} status={<Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />} />;
  if (sentTo) return <ChannelRow title={title} detail={sentTo} status={<span className="text-[12px] font-medium text-signal-ok">✓ נשלח</span>} />;
  if (!lecturer.email) return <ChannelRow title={title} detail="אין כתובת מייל למרצה" status={<span className="text-[12px] text-muted-foreground">לא זמין</span>} />;

  return (
    <ChannelRow
      title={title}
      detail={error || `למרצה, במייל: ${lecturer.email}`}
      preview={<><div className="font-medium">{fillTemplate(tpl.subject, values)}</div><p className="mt-1 whitespace-pre-line">{fillTemplate(tpl.body, values)}</p></>}
      edit={<>
        <input aria-label="נושא המייל" value={tpl.subject} onChange={(e) => setTpl({ ...tpl, subject: e.target.value })} maxLength={200}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-[13px] font-medium focus:border-primary focus:outline-none" />
        <textarea aria-label="תוכן המייל" ref={bodyRef} value={tpl.body} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} rows={6} maxLength={4000}
          className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none" />
        <div className="flex flex-wrap items-center gap-1.5">
          {ASSIGN_VARS.map((v) => (
            <button key={v.key} type="button" onClick={() => insert(v.key)} className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground">+ {v.label}</button>
          ))}
          <button type="button" onClick={() => setTpl({ subject: DEFAULT_EMAIL_SUBJECT, body: DEFAULT_EMAIL_BODY })} className="mr-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
            <RotateCcw className="h-3 w-3" /> ברירת מחדל
          </button>
        </div>
        <button type="button" onClick={onSave} disabled={!!busy} className="text-[13px] font-medium text-primary hover:underline">
          {busy === "save" ? "שומר…" : "שמירת הנוסח כברירת מחדל"}
        </button>
      </>}
      action={<SendButton onClick={onSend} disabled={!!busy}>{busy === "send" ? "שולח…" : "שליחה"}</SendButton>}
    />
  );
}