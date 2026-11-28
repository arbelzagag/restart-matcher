export const FIELD =
  "h-11 w-full rounded-xl border-[1.5px] border-input bg-card px-3 text-right text-[15px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

export function Field({ label, hint, className = "", children }) {
  return (
    <label dir="rtl" className={`block text-right ${className}`}>
      <span className="mb-1.5 block text-right text-[13px] font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-right text-[12px] leading-5 text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function TextField({ label, hint, className, ...props }) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input dir="rtl" {...props} className={FIELD} />
    </Field>
  );
}

// options: מחרוזות, או { value, label }
export function SelectField({ label, hint, options, className, ...props }) {
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o || "—" } : o));
  return (
    <Field label={label} hint={hint} className={className}>
      <select dir="rtl" {...props} className={`${FIELD} cursor-pointer`}>
        {items.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}