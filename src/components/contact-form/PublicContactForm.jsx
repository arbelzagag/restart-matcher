import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";
import PublicFormField from "@/components/contact-form/PublicFormField";
import FormSection from "@/components/contact-form/FormSection";
import { validateAnswers, placeKey, encodePlace, isFieldRequired, activeFields } from "@/lib/contact-form-defaults";
import { groupFields } from "@/lib/form-sections";

// הטופס הציבורי. onSubmit מחזיר { ok } או { ok: false, errors }.
export default function PublicContactForm({ config, onSubmit }) {
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  // אזור "הושלם" כשכל שדות החובה בו מולאו — לסימון ההתקדמות.
  const sectionDone = (fields) => {
    const req = fields.filter(isFieldRequired);
    return req.length > 0 && req.every((f) => (Array.isArray(answers[f.id]) ? answers[f.id].length : String(answers[f.id] ?? "").trim()));
  };

  // מעבר לשדה השגוי הראשון, לפי סדר הטופס — כדי שיהיה ברור מה לתקן.
  const focusFirstError = (errs) => {
    const first = config.fields.find((f) => errs[f.id]);
    const el = first && document.getElementById(`f-${first.id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateAnswers(config.fields, answers, config.lecturers, config.values);
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirstError(errs);
    setSending(true);
    const res = await onSubmit(answers).catch(() => ({ ok: false, errors: { _form: "השליחה נכשלה, נסו שוב בעוד רגע" } }));
    setSending(false);
    if (res.ok) setDone(true);
    else setErrors(res.errors || { _form: "השליחה נכשלה, נסו שוב בעוד רגע" });
  };

  return (
    <div className="mx-auto w-full max-w-[680px] rounded-3xl border border-border bg-card p-6 shadow-[0_20px_60px_-30px_rgba(0,112,122,0.35)] sm:p-10">
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-12 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <p className="mt-6 text-[22px] font-bold text-foreground">{config.success_message}</p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h1 className="text-[28px] font-bold leading-tight text-foreground sm:text-[32px]">{config.title}</h1>
            {config.description && <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{config.description}</p>}
            <p className="mt-3 text-[13px] text-muted-foreground">
              שדות המסומנים ב-<span className="font-bold text-destructive">*</span> הם שדות חובה
            </p>
            <div className="mt-8 grid gap-10 border-t border-border pt-8">
              {groupFields(activeFields(config.fields, answers)).map((s, i) => (
                <FormSection key={s.key} index={i} title={s.title} subtitle={s.subtitle} done={sectionDone(s.fields)}>
                  {s.fields.map((f) => (
                    <PublicFormField key={f.id} field={f} value={answers[f.id] ?? ""} error={errors[f.id]} lecturers={config.lecturers} values={config.values}
                      onChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
                      picked={!!answers[placeKey(f.id)]}
                      onPick={(p) => setAnswers((a) => ({ ...a, [placeKey(f.id)]: encodePlace(p) }))} />
                  ))}
                </FormSection>
              ))}
            </div>
            {Object.keys(errors).length > 0 && (
              <p role="alert" className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-[14px] font-medium text-destructive">
                {errors._form || "יש לתקן את השדות המסומנים"}
              </p>
            )}
            <button type="submit" disabled={sending} className="btn-primary mt-8 h-12 w-full text-[16px]">
              {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> שולח…</> : config.submit_label}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}