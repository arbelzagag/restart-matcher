import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, CheckCircle2, ExternalLink, Eye, Link2, FileVideo, ImageIcon, Loader2, Mail, RefreshCw, Star } from "lucide-react";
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
  const options = [
    { key: "email", label: f?.sentAt ? "שליחה שוב במייל" : "שליחה במייל", short: "מייל", icon: <Mail className="h-4 w-4 text-primary" aria-hidden="true" />, run: () => send("email") },
    { key: "whatsapp", label: f?.sentAt ? "שליחה שוב בוואטסאפ" : "שליחה בוואטסאפ", short: "וואטסאפ", icon: <WaGlyph />, run: () => send("whatsapp") },
    { key: "link", label: "העתקת קישור לטופס", short: "העתקת קישור", icon: <Link2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />, run: copy },
  ];
  const spin = <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />;
  // בחלונית שבלוח: רשימה נקייה, שורה לכל דרך שליחה.
  if (compact) {
    return (
      <div className="-mx-1 grid">
        {options.map((o) => (
          <button key={o.key} type="button" onClick={o.run} disabled={!!busy}
            className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-right text-[13.5px] font-semibold text-board-ink transition-colors hover:bg-secondary disabled:opacity-60">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary">{busy === o.key ? spin : o.icon}</span>
            {o.label}
          </button>
        ))}
      </div>
    );
  }
  // בתיק הפנייה: שורת כפתורים עדינים.
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.key} type="button" onClick={o.run} disabled={!!busy}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent/60 disabled:opacity-60">
          {busy === o.key ? spin : o.icon}
          {o.short}
        </button>
      ))}
    </div>
  );
}

const WA_PATH = "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.43-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.43 9.42zm8.02-17.45A11.27 11.27 0 0 0 12.05.72C5.8.72.72 5.8.72 12.05c0 2 .52 3.95 1.52 5.66L.62 23.28l5.7-1.5a11.3 11.3 0 0 0 5.73 1.46h.01c6.25 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.32-8.01z";
function WaGlyph() {
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" className="text-signal-ok" aria-hidden="true"><path d={WA_PATH} /></svg>;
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
        {!f.readAt && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[12px] font-semibold text-amber-700 ring-1 ring-amber-200">חדש</span>}
        {f.monday?.error && <span className="flex items-center gap-1 text-[12px] font-semibold text-amber-800"><AlertTriangle className="h-3.5 w-3.5" /> לא נשמר במאנדי</span>}
        <button type="button" onClick={() => setOpen(true)} className="mr-auto inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-[13.5px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent/60"><Eye className="h-4 w-4 text-primary" /> קריאת המשוב</button>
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
        <p className="text-[13.5px] text-muted-foreground">ההרצאה התקיימה. שליחת טופס המשוב ללקוח:</p>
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
