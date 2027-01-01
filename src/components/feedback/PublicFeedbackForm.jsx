import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, FileVideo, ImageIcon, Loader2, Star, Upload } from "lucide-react";
import FormSection from "@/components/contact-form/FormSection";
import { submitPublicFeedback, syncPublicFeedbackToMonday, uploadPublicFeedbackMedia } from "@/lib/feedback-fns";
import {
  FEEDBACK_TEXT_QUESTIONS, FEEDBACK_TEXT_MAX, RATING_LABELS, feedbackErrorsOf, MEDIA_MAX_FILES, MEDIA_MAX_BYTES, isMediaType,
} from "@/lib/feedback-questions";
import { cn } from "@/lib/utils";

// אותו עיצוב כמו טופס הזמנת ההרצאה (PublicContactForm / PublicFormField).
const INPUT =
  "w-full rounded-2xl border bg-card px-5 py-3 text-[16px] text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const CARD = "mx-auto w-full max-w-[680px] rounded-3xl border border-border bg-card p-5 shadow-[0_20px_60px_-30px_rgba(10,20,70,0.45)] sm:p-8";

function Field({ id, label, required, hint, error, counter, children }) {
  return (
    <div>
      <label id={`${id}-label`} htmlFor={id} className="mb-1.5 flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
        <span>{label}{required && <span aria-hidden className="mr-1 text-[16px] font-bold text-destructive">*</span>}</span>
      </label>
      {hint && <p id={`${id}-hint`} className="-mt-0.5 mb-2 text-[13px] leading-relaxed text-muted-foreground">{hint}</p>}
      {children}
      <div className="mt-1 flex items-start justify-between gap-3">
        {error ? <p id={`${id}-err`} role="alert" className="text-[13px] font-medium text-destructive">{error}</p> : <span />}
        {counter}
      </div>
    </div>
  );
}

// טופס המשוב ללקוח — אותן שאלות כמו בטופס «משוב לאחר הרצאה» במאנדי.
// שם המוסד, המרצה והתאריך ממולאים מראש מהפנייה, והלקוח יכול לתקן אותם. שליחה אחת בלבד.
export default function PublicFeedbackForm({ token, info }) {
  const submit = useServerFn(submitPublicFeedback);
  const upload = useServerFn(uploadPublicFeedbackMedia);
  const syncMonday = useServerFn(syncPublicFeedbackToMonday);
  const [form, setForm] = useState(() => ({
    orgName: info.orgName || "", fillerName: info.contactName || "", lecturerName: info.lecturerName || "",
    lectureDate: info.lectureDate || "", attendees: "", rating: 0, answers: {},
  }));
  const [hover, setHover] = useState(0);
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(info.submitted);
  const [files, setFiles] = useState(info.media || []);
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef(null);

  if (!info.found) return <div className={CARD}><p className="py-8 text-center text-[16px] text-foreground">הקישור לא תקין או שפג תוקפו</p></div>;
  if (done) {
    return (
      <div className={cn(CARD, "py-12 text-center")}>
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary"><CheckCircle2 className="h-8 w-8" /></span>
        <p className="mt-6 text-[22px] font-bold text-foreground">תודה על המשוב!</p>
        <p className="mt-1 text-[15px] text-muted-foreground">זה עוזר לנו להשתפר, לדייק ולפתח את המרצים</p>
      </div>
    );
  }

  const payload = (f) => ({ ...f, attendees: f.attendees === "" ? "" : Number(f.attendees) });
  const update = (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    if (tried) setErrors(feedbackErrorsOf(payload(next)));
  };
  const setAnswer = (k, v) => update({ answers: { ...form.answers, [k]: v } });

  const addFiles = async (list) => {
    setUploadError("");
    const picked = [...list];
    for (const file of picked) {
      if (files.length + uploading >= MEDIA_MAX_FILES) { setUploadError(`אפשר להעלות עד ${MEDIA_MAX_FILES} קבצים`); break; }
      if (!isMediaType(file.type)) { setUploadError("אפשר להעלות רק תמונות או סרטונים"); continue; }
      if (file.size > MEDIA_MAX_BYTES) { setUploadError(`${file.name}: הקובץ גדול מדי (עד 50MB)`); continue; }
      const fd = new FormData();
      fd.append("token", token);
      fd.append("file", file);
      setUploading((n) => n + 1);
      const res = await upload({ data: fd }).catch(() => null);
      setUploading((n) => n - 1);
      if (res?.ok) setFiles((fs) => [...fs, res.file]);
      else setUploadError(Object.values(res?.errors || {})[0] || "ההעלאה נכשלה, נסו שוב");
    }
  };

  const send = async (e) => {
    e.preventDefault();
    const data = payload(form);
    const errs = feedbackErrorsOf(data);
    setTried(true);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = document.querySelector("[aria-invalid='true']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.focus({ preventScroll: true });
      return;
    }
    setBusy(true);
    const answers = Object.fromEntries(Object.entries(form.answers).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const res = await submit({ data: { token, ...data, fillerName: form.fillerName.trim() || undefined, answers } }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setDone(true);
      // התמונות והסרטונים עולים למאנדי ברקע — הלקוח לא מחכה לזה, וניר יכול לשלוח שוב אם זה נכשל.
      if (files.length) syncMonday({ data: { token } }).catch(() => {});
    } else setErrors(res?.errors || { _form: "השליחה נכשלה, נסו שוב בעוד רגע" });
  };

  const aria = (key) => ({ "aria-invalid": errors[key] ? "true" : undefined, "aria-describedby": errors[key] ? `fb-${key}-err` : undefined });
  const cls = (key) => `${INPUT} ${errors[key] ? "border-destructive" : "border-border"}`;
  const shown = hover || form.rating;
  const counter = (v) => <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">{(v || "").length}/{FEEDBACK_TEXT_MAX}</span>;
  const sectionDone = (keys) => keys.every((k) => !feedbackErrorsOf(payload(form))[k]);

  return (
    <form onSubmit={send} noValidate className={CARD}>
      <p className="text-[13px] text-muted-foreground">
        שדות המסומנים ב-<span className="font-bold text-destructive">*</span> הם שדות חובה
      </p>
      <div className="mt-5 grid gap-7 border-t border-border pt-6">
        <FormSection index={0} title="פרטי ההרצאה" subtitle="מילאנו מראש לפי מה שרשום אצלנו. אפשר לתקן" done={sectionDone(["orgName", "lecturerName", "lectureDate", "attendees"])}>
          <Field id="fb-orgName" label="שם החברה / מוסד" required error={errors.orgName}>
            <input id="fb-orgName" {...aria("orgName")} value={form.orgName} maxLength={255} onChange={(e) => update({ orgName: e.target.value })} className={cls("orgName")} autoComplete="organization" />
          </Field>
          <Field id="fb-fillerName" label="שם ממלא הטופס">
            <input id="fb-fillerName" value={form.fillerName} maxLength={120} onChange={(e) => update({ fillerName: e.target.value })} className={cls("fillerName")} autoComplete="name" />
          </Field>
          <Field id="fb-lecturerName" label="שם המרצה" required error={errors.lecturerName}>
            <input id="fb-lecturerName" {...aria("lecturerName")} value={form.lecturerName} maxLength={120} onChange={(e) => update({ lecturerName: e.target.value })} className={cls("lecturerName")} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="fb-lectureDate" label="תאריך ההרצאה" required error={errors.lectureDate}>
              <input id="fb-lectureDate" type="date" {...aria("lectureDate")} value={form.lectureDate} onChange={(e) => update({ lectureDate: e.target.value })} className={cls("lectureDate")} />
            </Field>
            <Field id="fb-attendees" label="מספר האנשים שנכחו בהרצאה" required error={errors.attendees}>
              <input id="fb-attendees" type="number" inputMode="numeric" min={0} {...aria("attendees")} value={form.attendees} onChange={(e) => update({ attendees: e.target.value })} className={cls("attendees")} />
            </Field>
          </div>
        </FormSection>

        <FormSection index={1} title="הדירוג" done={form.rating > 0}>
          <fieldset aria-invalid={errors.rating ? "true" : undefined} aria-describedby={errors.rating ? "fb-rating-err" : undefined}>
            <legend className="mb-1.5 text-[14px] font-semibold text-foreground">
              מה הדירוג שהיית נותן להרצאה<span aria-hidden className="mr-1 text-[16px] font-bold text-destructive">*</span>
            </legend>
            <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => update({ rating: n })} onMouseEnter={() => setHover(n)} aria-label={`${n} מתוך 5`} aria-pressed={form.rating === n}
                  className="rounded-md p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                  <Star className={cn("h-9 w-9 transition-colors", n <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} aria-hidden="true" />
                </button>
              ))}
              <span className="mr-2 text-[14px] font-semibold text-muted-foreground">{RATING_LABELS[shown]}</span>
            </div>
            {errors.rating && <p id="fb-rating-err" role="alert" className="mt-1 text-[13px] font-medium text-destructive">{errors.rating}</p>}
          </fieldset>
        </FormSection>

        <FormSection index={2} title="ספרו לנו" subtitle="הדעה שלכם עוזרת לנו להשתפר, לדייק ולפתח את המרצים" done={sectionDone(["takeaway_text", "improve_text"])}>
          {FEEDBACK_TEXT_QUESTIONS.map((q) => {
            const id = `fb-${q.key}`;
            const v = form.answers[q.key] || "";
            return (
              <Field key={q.key} id={id} label={q.label} required={q.required} hint={q.hint} error={errors[q.key]} counter={q.rows > 1 ? counter(v) : null}>
                {q.rows > 1 ? (
                  <textarea id={id} {...aria(q.key)} rows={q.rows} maxLength={FEEDBACK_TEXT_MAX} value={v} onChange={(e) => setAnswer(q.key, e.target.value)} className={`${cls(q.key)} resize-y`} />
                ) : (
                  <input id={id} {...aria(q.key)} maxLength={FEEDBACK_TEXT_MAX} value={v} onChange={(e) => setAnswer(q.key, e.target.value)} className={cls(q.key)} />
                )}
              </Field>
            );
          })}

          <div>
            <p className="mb-1.5 text-[14px] font-semibold text-foreground">נשמח שתעלו תמונות / סרטונים מההרצאה</p>
            <button type="button" onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-background/50 px-4 py-8 text-center transition-colors hover:border-primary/50 hover:bg-accent/40">
              {uploading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <Upload className="h-6 w-6 text-primary" aria-hidden="true" />}
              <span className="text-[15px] font-semibold text-foreground">{uploading ? "מעלה…" : "בחירת קבצים להעלאה"}</span>
              <span className="text-[13px] text-muted-foreground">או גרירה לכאן · עד {MEDIA_MAX_FILES} קבצים, עד 50MB לקובץ</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            {uploadError && <p role="alert" className="mt-1 text-[13px] font-medium text-destructive">{uploadError}</p>}
            {files.length > 0 && (
              <ul className="mt-2 grid gap-1.5">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-xl bg-accent/50 px-3 py-2 text-[14px] text-foreground">
                    {f.type?.startsWith("video/") ? <FileVideo className="h-4 w-4 text-primary" /> : <ImageIcon className="h-4 w-4 text-primary" />}
                    <span className="truncate">{f.name || "קובץ"}</span>
                    <CheckCircle2 className="mr-auto h-4 w-4 text-primary" aria-label="הועלה" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </FormSection>
      </div>
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="mt-5 rounded-xl bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive">
          {errors._form || "יש לתקן את השדות המסומנים"}
        </p>
      )}
      <button type="submit" disabled={busy || uploading > 0} className="btn-primary mt-6 h-12 w-full text-[16px]">
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> שולח…</> : "שליחת המשוב"}
      </button>
    </form>
  );
}
