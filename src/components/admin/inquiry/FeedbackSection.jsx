import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, FileVideo, ImageIcon, Loader2, Mail, RefreshCw, Star } from "lucide-react";
import { FEEDBACK_TEXT_QUESTIONS } from "@/lib/feedback-questions";
import { toast } from "sonner";
import { adminGetFeedback, adminMarkFeedbackRead, adminPushFeedbackToMonday, adminSendFeedbackRequest, feedbackLink } from "@/lib/feedback-fns";
import { normalizePhone } from "@/lib/summons";
import { fmtDateTime } from "@/lib/treatment-history";

export function Stars({ value, size = "h-4 w-4" }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} מתוך 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} aria-hidden="true" />)}
    </span>
  );
}

// משוב הלקוח על הרצאה שהתקיימה: שליחת הקישור (מייל או וואטסאפ), מעקב אחרי התשובה, והצגת הדירוג וההערה.
export default function FeedbackSection({ opportunityId }) {
  const get = useServerFn(adminGetFeedback);
  const sendReq = useServerFn(adminSendFeedbackRequest);
  const markRead = useServerFn(adminMarkFeedbackRead);
  const pushMonday = useServerFn(adminPushFeedbackToMonday);
  const [f, setF] = useState(undefined);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    get({ data: { opportunityId: String(opportunityId) } }).then((v) => {
      setF(v);
      if (v?.submittedAt && !v.readAt) markRead({ data: { id: v.id } }).catch(() => {});
    }).catch(() => setF(null));
  }, [opportunityId]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async (channel) => {
    setBusy(channel);
    const res = await sendReq({ data: { opportunityId: String(opportunityId), channel, origin: window.location.origin } }).catch(() => null);
    setBusy("");
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "הטופס לא נשלח");
    setF(res.feedback);
    if (channel === "whatsapp") window.open(`https://wa.me/${normalizePhone(res.phone)}?text=${encodeURIComponent(res.text)}`, "_blank");
    else toast.success("טופס המשוב נשלח ללקוח במייל");
  };
  const resendMonday = async () => {
    setBusy("monday");
    const res = await pushMonday({ data: { id: f.id } }).catch(() => null);
    setBusy("");
    if (res?.feedback) setF((cur) => ({ ...cur, monday: res.feedback.monday }));
    if (res?.ok) toast.success("המשוב נשלח למאנדי");
    else toast.error(res?.message || "השליחה למאנדי נכשלה");
  };
  const copy = () => navigator.clipboard?.writeText(feedbackLink(window.location.origin, f.token)).then(() => toast.success("הקישור הועתק"));

  if (f === undefined) return <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>;

  if (f?.submittedAt) {
    const answered = FEEDBACK_TEXT_QUESTIONS.filter((q) => f.answers?.[q.key]);
    const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Stars value={f.rating} size="h-5 w-5" />
          <span className="text-[13px] text-muted-foreground">
            התקבל <bdi className="tabular-nums">{fmtDateTime(f.submittedAt)}</bdi>{f.fillerName ? ` · מילא/ה: ${f.fillerName}` : ""}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] sm:grid-cols-4">
          {[["מוסד", f.orgName], ["מרצה", f.lecturerName], ["תאריך", fmt(f.lectureDate)], ["נכחו", f.attendees ?? ""]].map(([k, v]) => (
            <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold text-foreground">{v === "" ? "—" : v}</dd></div>
          ))}
        </dl>
        {answered.map((q) => (
          <div key={q.key}>
            <p className="text-[12.5px] font-semibold text-muted-foreground">{q.label}</p>
            <p className="whitespace-pre-line rounded-lg bg-muted/50 px-3 py-2 text-[14px] leading-relaxed text-foreground">{f.answers[q.key]}</p>
          </div>
        ))}
        {!answered.length && f.comment && <p className="whitespace-pre-line rounded-lg bg-muted/50 px-3 py-2 text-[14px] leading-relaxed text-foreground">״{f.comment}״</p>}
        <MondayStatus monday={f.monday} busy={busy === "monday"} onResend={resendMonday} />
        {f.media?.length > 0 && (
          <div>
            <p className="text-[12.5px] font-semibold text-muted-foreground">תמונות וסרטונים מהלקוח</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {f.media.map((m, i) => (
                <li key={i}>
                  <a href={m.url || undefined} target="_blank" rel="noopener noreferrer" className="btn-ghost h-8 px-2 text-[13px]">
                    {m.type?.startsWith("video/") ? <FileVideo className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />} {m.name || `קובץ ${i + 1}`}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {f?.sentAt ? (
        <p className="flex items-center gap-2 text-[13.5px] text-foreground">
          <CheckCircle2 className="h-4 w-4 text-board-match" aria-hidden="true" />
          <span>נשלח {f.channel === "whatsapp" ? "בוואטסאפ" : "במייל"} וממתין לתשובת הלקוח</span>
          <span className="text-[12.5px] text-muted-foreground">· <bdi className="tabular-nums">{fmtDateTime(f.sentAt)}</bdi></span>
        </p>
      ) : (
        <p className="text-[13.5px] text-foreground">ההרצאה התקיימה. אפשר לשלוח ללקוח את טופס המשוב (דירוג, כמה שאלות קצרות והעלאת תמונות).</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => send("email")} disabled={!!busy} className="btn-secondary h-9 px-3 text-[13px]">
          {busy === "email" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} {f?.sentAt ? "שליחה שוב במייל" : "שליחה במייל"}
        </button>
        <button type="button" onClick={() => send("whatsapp")} disabled={!!busy} className="btn-secondary h-9 px-3 text-[13px]">
          {busy === "whatsapp" && <Loader2 className="h-4 w-4 animate-spin" />} {f?.sentAt ? "שליחה שוב בוואטסאפ" : "שליחה בוואטסאפ"}
        </button>
        {f?.token && (
          <button type="button" onClick={copy} className="btn-ghost h-9 px-3 text-[13px]"><Copy className="h-4 w-4" /> העתקת הקישור</button>
        )}
      </div>
    </div>
  );
}

// איפה המשוב במאנדי: קישור לפריט בבורד המשובים, או השגיאה וכפתור לשליחה חוזרת.
function MondayStatus({ monday, busy, onResend }) {
  if (!monday) return null;
  const failed = !!monday.error || !monday.itemUrl;
  return (
    <div className={`flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[13px] ${monday.error ? "bg-amber-50 text-amber-900" : "bg-muted/50 text-foreground"}`}>
      {monday.error ? <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /> : monday.itemUrl ? <CheckCircle2 className="h-4 w-4 shrink-0 text-board-match" aria-hidden="true" /> : null}
      <span>
        {monday.error ? `לא הכול נשלח למאנדי: ${monday.error}` : monday.itemUrl ? "נשמר בבורד המשובים במאנדי" : "המשוב עוד לא נשלח למאנדי"}
      </span>
      {monday.itemUrl && (
        <a href={monday.itemUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost h-8 px-2 text-[13px]"><ExternalLink className="h-4 w-4" /> פתיחה במאנדי</a>
      )}
      {failed && (
        <button type="button" onClick={onResend} disabled={busy} className="btn-secondary h-8 px-2 text-[13px]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} שליחה שוב למאנדי
        </button>
      )}
    </div>
  );
}
