import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, Eye, FileVideo, ImageIcon, Loader2, Mail, RefreshCw, Star } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminGetFeedback, adminMarkFeedbackRead, adminPushFeedbackToMonday, adminSendFeedbackRequest, feedbackLink } from "@/lib/feedback-fns";
import { FEEDBACK_TEXT_QUESTIONS } from "@/lib/feedback-questions";
import { normalizePhone } from "@/lib/summons";
import { fmtDateTime } from "@/lib/treatment-history";

export function Stars({ value, size = "h-4 w-4" }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} מתוך 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} aria-hidden="true" />)}
    </span>
  );
}

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

// טעינת המשוב של הרצאה אחת (לניר). reload אחרי שליחה או סימון שנקרא.
export function useFeedback(opportunityId, enabled = true) {
  const get = useServerFn(adminGetFeedback);
  const [f, setF] = useState(undefined);
  const reload = () => get({ data: { opportunityId: String(opportunityId) } }).then(setF).catch(() => setF(null));
  useEffect(() => { if (enabled) reload(); }, [opportunityId, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return [f, setF, reload];
}

// שליחת טופס המשוב: מייל, וואטסאפ או העתקת הקישור.
export function FeedbackSendButtons({ opportunityId, f, onSent, compact = false }) {
  const sendReq = useServerFn(adminSendFeedbackRequest);
  const [busy, setBusy] = useState("");
  const send = async (channel) => {
    setBusy(channel);
    const res = await sendReq({ data: { opportunityId: String(opportunityId), channel, origin: window.location.origin } }).catch(() => null);
    setBusy("");
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "הטופס לא נשלח");
    onSent?.(res.feedback);
    if (channel === "whatsapp") window.open(`https://wa.me/${normalizePhone(res.phone)}?text=${encodeURIComponent(res.text)}`, "_blank");
    else toast.success("טופס המשוב נשלח ללקוח במייל");
  };
  // העתקת הקישור: נוצר (או נשמר) קישור אישי, וניר שולח אותו בעצמו — בכל ערוץ שירצה.
  const copy = async () => {
    setBusy("link");
    const res = await sendReq({ data: { opportunityId: String(opportunityId), channel: "link", origin: window.location.origin } }).catch(() => null);
    setBusy("");
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "הקישור לא נוצר");
    onSent?.(res.feedback);
    const ok = await navigator.clipboard?.writeText(res.link).then(() => true).catch(() => false);
    if (ok) toast.success("הקישור לטופס המשוב הועתק. אפשר להדביק ולשלוח ללקוח");
    else window.prompt("הקישור לטופס המשוב:", res.link); // eslint-disable-line no-alert
  };
  const btn = compact ? "btn-secondary h-8 px-2.5 text-[12.5px]" : "btn-secondary h-9 px-3 text-[13px]";
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => send("email")} disabled={!!busy} className={btn}>
        {busy === "email" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} {f?.sentAt ? "שוב במייל" : "במייל"}
      </button>
      <button type="button" onClick={() => send("whatsapp")} disabled={!!busy} className={btn}>
        {busy === "whatsapp" && <Loader2 className="h-4 w-4 animate-spin" />} {f?.sentAt ? "שוב בוואטסאפ" : "בוואטסאפ"}
      </button>
      <button type="button" onClick={copy} disabled={!!busy} className={btn}>
        {busy === "link" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />} העתקת קישור
      </button>
    </div>
  );
}

// המשוב המלא כפי שהלקוח מילא אותו — שאלה ותשובה, לפי סדר הטופס.
export function FeedbackAnswers({ f }) {
  const rows = [
    ["שם החברה / מוסד", f.orgName], ["שם ממלא הטופס", f.fillerName], ["שם המרצה", f.lecturerName],
    ["תאריך ההרצאה", fmtDate(f.lectureDate)], ["מספר האנשים שנכחו בהרצאה", f.attendees ?? ""],
  ];
  const answered = FEEDBACK_TEXT_QUESTIONS.some((q) => f.answers?.[q.key]);
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k}><dt className="text-[12.5px] text-muted-foreground">{k}</dt><dd className="text-[14.5px] font-semibold text-foreground">{v === "" || v == null ? "—" : v}</dd></div>
        ))}
      </dl>
      <div>
        <p className="text-[12.5px] text-muted-foreground">מה הדירוג שהיית נותן להרצאה</p>
        <Stars value={f.rating || 0} size="h-6 w-6" />
      </div>
      {FEEDBACK_TEXT_QUESTIONS.map((q) => (
        <div key={q.key}>
          <p className="text-[12.5px] font-semibold text-muted-foreground">{q.label}</p>
          <p className="mt-0.5 whitespace-pre-line rounded-lg bg-muted/50 px-3 py-2 text-[14.5px] leading-relaxed text-foreground">{f.answers?.[q.key] || "—"}</p>
        </div>
      ))}
      {!answered && f.comment && (
        <div>
          <p className="text-[12.5px] font-semibold text-muted-foreground">תשובות הלקוח</p>
          <p className="mt-0.5 whitespace-pre-line rounded-lg bg-muted/50 px-3 py-2 text-[14.5px] leading-relaxed text-foreground">{f.comment}</p>
        </div>
      )}
      <div>
        <p className="text-[12.5px] font-semibold text-muted-foreground">תמונות / סרטונים מההרצאה</p>
        {f.media?.length ? (
          <ul className="mt-1 flex flex-wrap gap-2">
            {f.media.map((m, i) => (
              <li key={i}>
                <a href={m.url || undefined} target="_blank" rel="noopener noreferrer" className="btn-secondary h-8 px-2.5 text-[13px]">
                  {m.type?.startsWith("video/") ? <FileVideo className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />} {m.name || `קובץ ${i + 1}`}
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="text-[14px] text-foreground">—</p>}
      </div>
    </div>
  );
}

// חלון «קריאת המשוב»: הטופס המלא, וכפתור לסימון שנקרא — רק אז ההתראה יורדת מהלוח ומיומן הפעילות.
export function FeedbackDialog({ open, onOpenChange, opportunityId, title, onRead }) {
  const [f, setF] = useFeedback(opportunityId, open);
  const markRead = useServerFn(adminMarkFeedbackRead);
  const pushMonday = useServerFn(adminPushFeedbackToMonday);
  const [busy, setBusy] = useState(false);
  const [mondayBusy, setMondayBusy] = useState(false);
  const resendMonday = async () => {
    setMondayBusy(true);
    const res = await pushMonday({ data: { id: f.id } }).catch(() => null);
    setMondayBusy(false);
    if (res?.feedback) setF((cur) => ({ ...cur, monday: res.feedback.monday }));
    if (res?.ok) toast.success("המשוב נשלח למאנדי");
    else toast.error(res?.message || "השליחה למאנדי נכשלה");
  };
  const read = async () => {
    setBusy(true);
    const res = await markRead({ data: { id: f.id } }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "הסימון לא נשמר");
    setF({ ...f, readAt: new Date().toISOString() });
    toast.success("המשוב סומן כנקרא");
    onRead?.();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-h-[90vh] max-w-[640px] overflow-y-auto text-right">
        <DialogHeader className="pr-8 text-right">
          <DialogTitle className="text-right">משוב הלקוח{title ? ` · ${title}` : ""}</DialogTitle>
          <DialogDescription className="text-right">
            {f?.submittedAt ? <>התקבל <bdi className="tabular-nums">{fmtDateTime(f.submittedAt)}</bdi></> : "טרם התקבל משוב"}
          </DialogDescription>
        </DialogHeader>
        {f === undefined ? <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          : !f?.submittedAt ? <p className="py-4 text-[14px] text-muted-foreground">הלקוח עוד לא מילא את הטופס.</p>
          : (
            <>
              <FeedbackAnswers f={f} />
              <MondayStatus monday={f.monday} busy={mondayBusy} onResend={resendMonday} />
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-4">
                {f.readAt ? (
                  <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-board-match"><CheckCircle2 className="h-4 w-4" /> נקרא <bdi className="tabular-nums font-normal text-muted-foreground">{fmtDateTime(f.readAt)}</bdi></span>
                ) : (
                  <button type="button" onClick={read} disabled={busy} className="btn-primary h-10 px-4 text-[14px]">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} קראתי את המשוב
                  </button>
                )}
                <button type="button" onClick={() => onOpenChange(false)} className="btn-ghost h-10 px-3 text-[14px]">סגירה</button>
              </div>
            </>
          )}
      </DialogContent>
    </Dialog>
  );
}

// משוב הלקוח בתיק הפנייה (הרצאה שהתקיימה): מצב קצר, שליחה, וכפתור לפתיחת המשוב המלא.
export default function FeedbackSection({ opportunityId }) {
  const [f, setF, reload] = useFeedback(opportunityId);
  const [open, setOpen] = useState(false);

  if (f === undefined) return <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>;

  if (f?.submittedAt) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Stars value={f.rating || 0} size="h-5 w-5" />
        <span className="text-[13px] text-muted-foreground">התקבל <bdi className="tabular-nums">{fmtDateTime(f.submittedAt)}</bdi></span>
        {!f.readAt && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[12px] font-bold text-amber-800">חדש · טרם נקרא</span>}
        {f.monday?.error && <span className="flex items-center gap-1 text-[12px] font-semibold text-amber-800"><AlertTriangle className="h-3.5 w-3.5" /> לא נשמר במאנדי</span>}
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary mr-auto h-9 px-3 text-[13px]"><Eye className="h-4 w-4" /> קריאת המשוב</button>
        <FeedbackDialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reload(); }} opportunityId={opportunityId} />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {f?.sentAt ? (
        <p className="flex items-center gap-2 text-[13.5px] text-foreground">
          <CheckCircle2 className="h-4 w-4 text-board-match" aria-hidden="true" />
          <span>{f.channel === "whatsapp" ? "נשלח בוואטסאפ" : f.channel === "email" ? "נשלח במייל" : "הקישור הועתק"} וממתין לתשובת הלקוח</span>
          <span className="text-[12.5px] text-muted-foreground">· <bdi className="tabular-nums">{fmtDateTime(f.sentAt)}</bdi></span>
        </p>
      ) : (
        <p className="text-[13.5px] text-foreground">ההרצאה התקיימה. אפשר לשלוח ללקוח את טופס המשוב:</p>
      )}
      <FeedbackSendButtons opportunityId={opportunityId} f={f} onSent={setF} />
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
