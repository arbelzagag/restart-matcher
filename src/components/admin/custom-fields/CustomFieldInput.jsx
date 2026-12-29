import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import AutoTextarea from "@/components/AutoTextarea";
import { ChipSelect } from "@/components/lecturer/profile/ChipSelect";
import { EditField, inputCls } from "@/components/admin/LecturerEditParts";
import { valueError } from "@/lib/custom-fields";
import { adminSaveLecturerFieldValue } from "@/lib/custom-fields-fns";

// שדה אחד שאדמין הוסיף, עם שמירה אוטומטית כמו בשאר הטופס. יציאה מהעריכה שומרת מיד את מה שהוקלד.
export default function CustomFieldInput({ field, recordId, saved, onSaved, action }) {
  const save = useServerFn(adminSaveLecturerFieldValue);
  const [value, setValue] = useState(saved);
  const [status, setStatus] = useState(null); // null | saving | saved
  const [error, setError] = useState(null);
  const pending = useRef(null);
  const timer = useRef(null);
  const chain = useRef(Promise.resolve());
  const mounted = useRef(false);

  // הערכים נטענו אחרי שהשדה כבר על המסך, ועוד לא הוקלד בו כלום.
  useEffect(() => { if (pending.current === null) setValue(saved); }, [saved]);

  const flush = () => {
    clearTimeout(timer.current);
    const next = pending.current;
    if (next === null) return;
    // שמירות של אותו שדה רצות אחת אחרי השנייה, כדי שהאחרונה תקבע.
    chain.current = chain.current.then(async () => {
      const res = await save({ data: { fieldId: field.id, recordId, value: next } }).catch(() => ({ ok: false, errors: { _form: "השמירה נכשלה. נסו שוב" } }));
      const message = res.ok ? null : Object.values(res.errors || {})[0];
      if (res.ok) {
        if (pending.current === next) pending.current = null;
        onSaved(field.id, res.value);
      }
      if (mounted.current) { setError(message); setStatus(res.ok ? "saved" : null); }
      else if (message) toast.error(`״${field.label}״ לא נשמר: ${message}`);
    });
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; flushRef.current(); }; }, []);

  const change = (next, now) => {
    setValue(next);
    pending.current = next;
    clearTimeout(timer.current);
    const bad = valueError(field, next.trim(), saved);
    setError(bad);
    if (bad) { pending.current = null; return setStatus(null); }
    setStatus("saving");
    timer.current = setTimeout(() => flushRef.current(), now ? 0 : 800);
  };

  const text = { value, className: inputCls, "aria-label": field.label, "aria-invalid": !!error, onChange: (e) => change(e.target.value) };
  const label = <>{field.label}{status && <span className="ms-2 font-normal" aria-live="polite">{status === "saving" ? "שומר…" : "נשמר"}</span>}</>;
  return (
    <EditField label={label} error={error} full={field.type === "long_text"} action={action}>
      {field.type === "long_text" ? <AutoTextarea minRows={3} {...text} />
        : field.type === "number" ? <input inputMode="decimal" {...text} />
        : field.type === "date" ? <input type="date" {...text} />
        : field.type === "boolean" ? (
          <ChipSelect options={["כן", "לא"]} value={value ? [value === "true" ? "כן" : "לא"] : []}
            onChange={(v) => { const last = v.at(-1); change(!last ? "" : last === "כן" ? "true" : "false", true); }} />
        ) : field.type === "choice" ? (
          <select {...text} onChange={(e) => change(e.target.value, true)}>
            <option value="">לא נבחר</option>
            {[...new Set([...field.options, ...(value ? [value] : [])])].map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : <input {...text} />}
    </EditField>
  );
}
