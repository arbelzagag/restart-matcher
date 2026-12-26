import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";
import PublicFormField from "@/components/contact-form/PublicFormField";
import FormSection from "@/components/contact-form/FormSection";
import { validateAnswers, placeKey, encodePlace, isFieldRequired, activeFields } from "@/lib/contact-form-defaults";
import { groupFields } from "@/lib/form-sections";

// תאריך ושעה מוצגים יחד בשורה אחת, כשני שדות נפרדים.
function pairDateTime(fields) {
  const rows = [];
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const pairWith = fields.findIndex((g, j) => j !== i && (f.type === "date" ? g.type === "time" : f.type === "time" && g.type === "date"));
    if (pairWith > i) rows.push(f.type === "date" ? [f, fields[pairWith]] : [fields[pairWith], f]);
    else if (pairWith === -1) rows.push([f]);
  }
  return rows;
}

// הטופס הציבורי. onSubmit מחזיר { ok, inquiryNumber } או { ok: false, errors }.
export default function PublicContactForm({ config, onSubmit, hideHeader = false }) {
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [inquiryNumber, setInquiryNumber] = useState(null);

  const check = (a) => validateAnswers(config.fields, a, config.lecturers, config.values);
  const liveErrors = useMemo(
    () => validateAnswers(config.fields, answers, config.lecturers, config.values),
    [answers, config.fields, config.lecturers, config.values],
  );

  // אזור "הושלם" כשכל שדות החובה בו מולאו ותקינים — לסימון ההתקדמות.
  const sectionDone = (fields) => {
    const req = fields.filter(isFieldRequired);
    const filled = (f) => (Array.isArray(answers[f.id]) ? answers[f.id].length : String(answers[f.id] ?? "").trim());
    return req.length > 0 && req.every(filled) && !fields.some((f) => liveErrors[f.id]);
  };

  // מעבר לשדה השגוי הראשון, לפי סדר התצוגה — כדי שיהיה ברור מה לתקן.
  // בבחירה (עיגולים) המיקוד עובר לאפשרות הראשונה, כי הקבוצה עצמה אינה ניתנת למיקוד.
  const focusFirstError = (errs) => {
    const first = activeFields(config.fields, answers).find((f) => errs[f.id]);
    const box = first && document.getElementById(`f-${first.id}`);
    const el = box?.matches("input, select, textarea, button") ? box : box?.querySelector("input, select, textarea, button");
    box?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = check(answers);
    setSubmitted(true);
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirstError(errs);
    setSending(true);
    const res = await onSubmit(answers).catch(() => ({ ok: false, errors: { _form: "השליחה נכשלה, נסו שוב בעוד רגע" } }));
    setSending(false);
    if (res.ok) {
      setInquiryNumber(res.inquiryNumber || null);
      setDone(true);
    }
    else setErrors(res.errors || { _form: "השליחה נכשלה, נסו שוב בעוד רגע" });
  };

  // אחרי ניסיון שליחה — השגיאות מתעדכנות בכל שינוי, כך ששדה שתוקן מפסיק להיות מסומן.
  const change = (id, v) => {
    const next = { ...answers, [id]: v };
    setAnswers(next);
    if (submitted) setErrors(check(next));
  };

  const field = (f, inRow = false) => (
    <PublicFormField key={f.id} field={f} inRow={inRow} value={answers[f.id] ?? ""} error={errors[f.id]} lecturers={config.lecturers} values={config.values}
      onChange={(v) => change(f.id, v)}
      picked={!!answers[placeKey(f.id)]}
      onPick={(p) => setAnswers((a) => ({ ...a, [placeKey(f.id)]: encodePlace(p) }))} />
  );

  return (
    <div className="mx-auto w-full max-w-[680px] rounded-3xl border border-border bg-card p-5 shadow-[0_20px_60px_-30px_rgba(10,20,70,0.45)] sm:p-8">
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-12 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <p className="mt-6 text-[22px] font-bold text-foreground">{config.success_message}</p>
            {inquiryNumber && (
              <p className="mt-3 text-[16px] text-muted-foreground">
                מספר הפנייה: <span className="font-semibold text-foreground tabular-nums">{inquiryNumber}</span>
              </p>
            )}
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {!hideHeader && (
              <>
                <h1 className="text-[28px] font-bold leading-tight text-foreground sm:text-[32px]">{config.title}</h1>
                {config.description && <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{config.description}</p>}
              </>
            )}
            <p className={`${hideHeader ? "" : "mt-3"} text-[13px] text-muted-foreground`}>
              שדות המסומנים ב-<span className="font-bold text-destructive">*</span> הם שדות חובה
            </p>
            <div className="mt-5 grid gap-7 border-t border-border pt-6">
              {groupFields(activeFields(config.fields, answers)).map((s, i) => (
                <FormSection key={s.key} index={i} title={s.title} subtitle={s.subtitle} done={sectionDone(s.fields)}>
                  {pairDateTime(s.fields).map((row) =>
                    row.length > 1 ? (
                      <div key={row[0].id} className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">{row.map((f) => field(f, true))}</div>
                    ) : (
                      field(row[0])
                    )
                  )}
                </FormSection>
              ))}
            </div>
            {Object.keys(errors).length > 0 && (
              <p role="alert" className="mt-5 rounded-xl bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive">
                {errors._form || "יש לתקן את השדות המסומנים"}
              </p>
            )}
            <button type="submit" disabled={sending} className="btn-primary mt-6 h-12 w-full text-[16px]">
              {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> שולח…</> : config.submit_label}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}