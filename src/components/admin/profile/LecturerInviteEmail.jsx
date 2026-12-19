import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail, Loader2, CalendarPlus, CheckCircle2, Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { getAssignmentEmailTemplate, saveAssignmentEmailTemplate, sendAssignmentInvite } from "@/lib/assignment-message-fns";
import { ASSIGN_VARS, DEFAULT_EMAIL_SUBJECT, DEFAULT_EMAIL_BODY, fillTemplate } from "@/lib/assignment-template";

// הקישור מגיע מהשרת כנתיב יחסי — משלימים את כתובת האפליקציה לתצוגה.
export const withOrigin = (values) =>
  values?.["קישור"]?.startsWith("/") && typeof window !== "undefined" ? { ...values, "קישור": window.location.origin + values["קישור"] } : values;
const errOf = (res, fallback) => Object.values(res?.errors || {})[0] || fallback;

// מייל זימון ליומן למרצה: תבנית עם משתנים, תצוגה מקדימה, שמירת התבנית ושליחה.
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
    else setError(errOf(res, "המייל לא נשלח — נסו שוב"));
  };

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-center gap-2 text-[14px] font-bold text-foreground">
        <Mail className="h-4 w-4 text-primary" /> מייל זימון ליומן למרצה
        <span className="mr-auto text-[12px] font-medium text-muted-foreground">{lecturer.email || "אין כתובת מייל"}</span>
      </div>
      {!tpl ? (
        <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
      ) : sentTo ? (
        <p className="mt-2 flex items-center gap-2 rounded-lg bg-green-50 p-2.5 text-[13px] font-semibold text-green-700">
          <CheckCircle2 className="h-4 w-4" /> הזימון נשלח ל-{sentTo} עם קובץ יומן מצורף
        </p>
      ) : (
        <div className="mt-2 space-y-2">
          <input value={tpl.subject} onChange={(e) => setTpl({ ...tpl, subject: e.target.value })} maxLength={200}
            className="w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-[13px] font-semibold focus:border-primary focus:outline-none" />
          <textarea ref={bodyRef} value={tpl.body} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} rows={6} maxLength={4000}
            className="w-full resize-y rounded-lg border border-border bg-background/60 px-3 py-2 text-[13px] leading-relaxed focus:border-primary focus:outline-none" />
          <div className="flex flex-wrap items-center gap-1.5">
            {ASSIGN_VARS.map((v) => (
              <button key={v.key} type="button" onClick={() => insert(v.key)} className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary">+ {v.label}</button>
            ))}
            <button type="button" onClick={() => setTpl({ subject: DEFAULT_EMAIL_SUBJECT, body: DEFAULT_EMAIL_BODY })} className="mr-auto inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary">
              <RotateCcw className="h-3 w-3" /> ברירת מחדל
            </button>
          </div>
          <div className="rounded-lg bg-accent/50 p-3 text-[13px]">
            <div className="text-[12px] font-bold text-primary">תצוגה מקדימה</div>
            <div className="mt-1 font-semibold text-foreground">{fillTemplate(tpl.subject, values)}</div>
            <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground">{fillTemplate(tpl.body, values)}</p>
          </div>
          {error && <p role="alert" className="text-[13px] font-semibold text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={onSave} disabled={!!busy} className="btn-ghost h-9 flex-1 text-[14px]">
              {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} שמירת תבנית
            </button>
            <button type="button" onClick={onSend} disabled={!!busy || !lecturer.email} className="btn-primary h-9 flex-1 text-[14px]">
              {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />} שליחת הזימון
            </button>
          </div>
        </div>
      )}
    </div>
  );
}