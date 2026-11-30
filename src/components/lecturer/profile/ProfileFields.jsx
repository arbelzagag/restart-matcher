export const FIELD =
  "h-11 w-full rounded-xl border-[1.5px] border-input bg-card px-3 text-right text-[15px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

// error: הודעת שגיאה מהשרת, מוצגת מתחת לשדה.
export function Field({ label, hint, error, className = "", children }) {
  return (
    <label dir="rtl" className={`block text-right ${className}`}>
      <span className="mb-1.5 block text-right text-[13px] font-medium text-muted-foreground">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1.5 block text-right text-[12px] font-medium leading-5 text-destructive">{error}</span>
      ) : (
        hint && <span className="mt-1.5 block text-right text-[12px] leading-5 text-muted-foreground">{hint}</span>
      )}
    </label>
  );
}

// inputDir: "rtl" לעברית/מספרים, "ltr" לתוכן לטיני כמו אימייל וטלפון — תמיד מיושר לימין.
export function TextField({ label, hint, error, className, inputClassName = "", inputDir = "rtl", ...props }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      <input dir={inputDir} aria-invalid={!!error} {...props} className={`${FIELD} text-right ${error ? "border-destructive" : ""} ${inputClassName}`} />
    </Field>
  );
}

// options: מחרוזות, או { value, label }
export function SelectField({ label, hint, error, options, className, ...props }) {
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o || "—" } : o));
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      <select dir="rtl" {...props} className={`${FIELD} cursor-pointer text-right`}>
        {items.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}