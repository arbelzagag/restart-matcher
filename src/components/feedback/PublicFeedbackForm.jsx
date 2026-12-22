import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Star } from "lucide-react";
import { submitPublicFeedback } from "@/lib/feedback-fns";
import { cn } from "@/lib/utils";

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");
const LABELS = ["", "לא טוב", "בסדר", "טוב", "טוב מאוד", "מצוין"];

// הלקוח מדרג את ההרצאה (1–5) ויכול לכתוב הערה. שליחה אחת בלבד.
export default function PublicFeedbackForm({ token, info }) {
  const submit = useServerFn(submitPublicFeedback);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(info.submitted);
  const [error, setError] = useState("");

  const card = "mx-auto w-full max-w-[560px] rounded-3xl border border-border bg-card p-6 shadow-[0_20px_60px_-30px_rgba(10,20,70,0.45)] sm:p-8";
  if (!info.found) return <div className={card}><p className="text-center text-[16px] text-foreground">הקישור לא תקין או שפג תוקפו</p></div>;
  if (done) {
    return (
      <div className={cn(card, "py-12 text-center")}>
        <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden="true" />
        <p className="mt-4 text-[22px] font-bold text-foreground">תודה על המשוב!</p>
        <p className="mt-1 text-[15px] text-muted-foreground">זה עוזר לנו להמשיך להביא הרצאות טובות</p>
      </div>
    );
  }

  const send = async (e) => {
    e.preventDefault();
    if (!rating) return setError("יש לבחור דירוג");
    setBusy(true);
    setError("");
    const res = await submit({ data: { token, rating, comment: comment.trim() || undefined } }).catch(() => null);
    setBusy(false);
    if (res?.ok) setDone(true);
    else setError(Object.values(res?.errors || {})[0] || "השליחה נכשלה, נסו שוב בעוד רגע");
  };
  const shown = hover || rating;

  return (
    <form onSubmit={send} className={card} noValidate>
      <h1 className="text-[26px] font-bold leading-tight text-foreground">איך הייתה ההרצאה?</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
        {info.contactName ? `${info.contactName}, ` : ""}נשמח לשמוע על ההרצאה
        {info.lecturerName && <> של <b className="text-foreground">{info.lecturerName}</b></>}
        {info.lectureTitle && <> בנושא <b className="text-foreground">{info.lectureTitle}</b></>}
        {info.lectureDate && <> ב-<bdi>{fmtDate(info.lectureDate)}</bdi></>}.
      </p>
      <fieldset className="mt-6">
        <legend className="text-[15px] font-semibold text-foreground">הדירוג שלכם <span className="text-destructive">*</span></legend>
        <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} aria-label={`${n} מתוך 5`} aria-pressed={rating === n}
              className="rounded-md p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              <Star className={cn("h-9 w-9 transition-colors", n <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} aria-hidden="true" />
            </button>
          ))}
          <span className="mr-2 text-[14px] font-semibold text-muted-foreground">{LABELS[shown]}</span>
        </div>
      </fieldset>
      <label className="mt-6 block text-[15px] font-semibold text-foreground" htmlFor="fb-comment">מה עוד תרצו לספר לנו?</label>
      <textarea id="fb-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={4} maxLength={2000} placeholder="מה אהבתם, מה אפשר לשפר"
        className="mt-2 w-full resize-y rounded-xl border border-border bg-background/60 px-3 py-2 text-[15px] leading-relaxed focus:border-primary focus:outline-none" />
      {error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-4 py-2.5 text-[14px] font-medium text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-5 h-12 w-full text-[16px]">
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> שולח…</> : "שליחת המשוב"}
      </button>
    </form>
  );
}
