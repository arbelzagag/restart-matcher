import { useState } from "react";
import { toast } from "sonner";
import { EditField, inputCls } from "@/components/admin/LecturerEditParts";
import { FIELD_TYPES, MAX_LABEL, MAX_OPTIONS } from "@/lib/custom-fields";

const HINT = "text-[13.5px] text-muted-foreground";
const linesOf = (text) => text.split("\n").map((x) => x.trim()).filter(Boolean);

// הוספת שדה או עריכה שלו, במקום שבו הוא מופיע בכרטיס. onSubmit מחזיר { ok, errors }.
export default function CustomFieldForm({ field, onSubmit, onHide, onClose }) {
  const [label, setLabel] = useState(field?.label || "");
  const [type, setType] = useState(field?.type || "text");
  const [options, setOptions] = useState((field?.options || []).join("\n"));
  const [forAll, setForAll] = useState(!!field && !field.recordId);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    const res = await action();
    if (res.ok) { if (res.warning) toast.warning(res.warning, { duration: 10000 }); return onClose(); }
    setBusy(false);
    setErrors(res.errors || {});
  };
  const submit = (e) => {
    e.preventDefault();
    const list = linesOf(options);
    if (type === "choice" && list.length > MAX_OPTIONS) return setErrors({ options: `עד ${MAX_OPTIONS} אפשרויות` });
    if (type === "choice" && list.some((o) => o.length > MAX_LABEL)) return setErrors({ options: `עד ${MAX_LABEL} תווים לאפשרות` });
    run(() => onSubmit({ label, type, forAll, ...(type === "choice" ? { options: list } : {}) }));
  };

  return (
    <form onSubmit={submit} aria-label={field ? "עריכת שדה" : "הוספת שדה"} className="space-y-4 rounded-xl border border-primary/40 bg-accent/30 p-4 sm:col-span-2">
      <EditField label="שם השדה" error={errors.label}>
        <input autoFocus aria-label="שם השדה" value={label} maxLength={MAX_LABEL} onChange={(e) => setLabel(e.target.value)} placeholder="למשל: מגיע עם רכב" className={inputCls} />
      </EditField>
      {!field && (
        <EditField label="מה ממלאים בו?">
          <div className="flex flex-wrap gap-2">
            {FIELD_TYPES.map((t) => (
              <button key={t.value} type="button" aria-pressed={type === t.value} onClick={() => setType(t.value)}
                className={`rounded-full border px-3.5 py-1.5 text-sm ${type === t.value ? "border-primary bg-accent font-semibold text-accent-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>{t.label}</button>
            ))}
          </div>
        </EditField>
      )}
      {type === "choice" && (
        <EditField label="האפשרויות, כל אחת בשורה" error={errors.options}>
          <textarea aria-label="האפשרויות" rows={4} value={options} onChange={(e) => setOptions(e.target.value)} placeholder={"קטן\nבינוני\nגדול"} className={inputCls} />
          {field && <p className="mt-1 text-[13px] text-muted-foreground">אפשרות שמסירים נשארת אצל מרצים שכבר נבחרה אצלם.</p>}
        </EditField>
      )}
      {field && !field.recordId ? <p className={HINT}>השדה מופיע אצל כל המרצים, והשינוי יחול אצל כולם.</p> : (
        <fieldset>
          <legend className="mb-1 text-[13px] font-medium text-muted-foreground">אצל מי השדה מופיע?</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[[false, "רק למרצה הזה"], [true, "לכל המרצים"]].map(([all, text]) => (
              <label key={text} className="flex cursor-pointer items-center gap-2 text-[15px]">
                <input type="radio" name="field-scope" checked={forAll === all} onChange={() => setForAll(all)} className="h-4 w-4 accent-primary" /> {text}
              </label>
            ))}
          </div>
          {forAll && <p className={`mt-1.5 ${HINT}`}>לכל מרצה ממלאים בנפרד. אם השדה כבר קיים אצל מרצה אחר, מה שמולא שם יישמר. אחר כך אפשר להסתיר את השדה, אבל לא להחזיר אותו למרצה אחד.</p>}
        </fieldset>
      )}
      <p className={HINT}>רק אדמין רואה את השדה, המרצים לא.</p>
      {errors._form && <p role="alert" className="text-[14px] font-semibold text-destructive">{errors._form}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy || !label.trim()} className="btn-primary disabled:opacity-40">{busy ? "שומר…" : field ? "שמירה" : "הוספת השדה"}</button>
        <button type="button" disabled={busy} onClick={onClose} className="btn-ghost">ביטול</button>
        {field && <button type="button" disabled={busy} onClick={() => run(onHide)} className="ms-auto rounded-lg px-3 py-2 text-[14px] font-semibold text-muted-foreground hover:bg-card">הסתרת השדה</button>}
      </div>
    </form>
  );
}
