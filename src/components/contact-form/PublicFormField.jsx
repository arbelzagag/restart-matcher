import LecturerMultiSelect from "@/components/contact-form/LecturerMultiSelect";

const INPUT =
  "w-full rounded-xl border bg-card px-4 py-3 text-[16px] text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

const HTML_TYPE = { text: "text", phone: "tel", email: "email", date: "date", time: "time" };

export default function PublicFormField({ field, value, error, onChange, lecturers = [] }) {
  const cls = `${INPUT} ${error ? "border-destructive" : "border-border"}`;
  const id = `f-${field.id}`;
  let control;
  if (field.type === "textarea") {
    control = <textarea id={id} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={`${cls} resize-y`} />;
  } else if (field.type === "select") {
    control = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">בחירה…</option>
        {(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (field.type === "lecturer") {
    control = (
      <>
        <LecturerMultiSelect id={id} value={Array.isArray(value) ? value : []} lecturers={lecturers} onChange={onChange} invalid={!!error} />
        <p className="mt-1.5 text-[13px] text-muted-foreground">אפשר לבחור עד 3 מרצים. נבדוק את הזמינות שלהם ונחזור אליכם. הבחירה היא העדפה בלבד, והשיבוץ הסופי תלוי בזמינות ובהתאמה.</p>
      </>
    );
  } else if (field.type === "yesno") {
    control = (
      <div className="flex gap-2">
        {["כן", "לא"].map((o) => (
          <button key={o} type="button" onClick={() => onChange(value === o ? "" : o)}
            className={`h-11 flex-1 rounded-xl border text-[15px] font-semibold transition-colors ${value === o ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent"}`}>
            {o}
          </button>
        ))}
      </div>
    );
  } else {
    control = <input id={id} type={HTML_TYPE[field.type] || "text"} dir={field.type === "email" || field.type === "phone" ? "ltr" : undefined} value={value} onChange={(e) => onChange(e.target.value)} className={`${cls} ${field.type === "email" || field.type === "phone" ? "text-right" : ""}`} />;
  }
  const wide = field.type === "textarea" || field.type === "yesno" || field.type === "lecturer";
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-semibold text-foreground">
        {field.label}
        {field.required && <span className="mr-1 text-primary">*</span>}
      </label>
      {control}
      {error && <p className="mt-1 text-[13px] font-medium text-destructive">{error}</p>}
    </div>
  );
}