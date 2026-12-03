import LecturerMultiSelect from "@/components/contact-form/LecturerMultiSelect";
import ValueChips from "@/components/contact-form/ValueChips";
import RadioOptions from "@/components/contact-form/RadioOptions";
import PhoneInput from "@/components/contact-form/PhoneInput";
import AddressAutocomplete from "@/components/contact-form/AddressAutocomplete";
import { isFieldRequired, isAddressField } from "@/lib/contact-form-defaults";

const INPUT =
  "w-full rounded-xl border bg-card px-4 py-3 text-[16px] text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

const HTML_TYPE = { text: "text", phone: "tel", email: "email", date: "date", time: "time" };

export default function PublicFormField({ field: rawField, value, error, onChange, onPick, picked, lecturers = [], values = [] }) {
  const field = { ...rawField, required: isFieldRequired(rawField), type: isAddressField(rawField) ? "address" : rawField.type };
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
  } else if (field.type === "values") {
    control = (
      <>
        <ValueChips id={id} value={Array.isArray(value) ? value : []} values={values} onChange={onChange} invalid={!!error} />
        <p className="mt-1.5 text-[13px] text-muted-foreground">מומלץ לבחור. זה יעזור לנו להתאים לכם את המרצה וההרצאה הנכונים.</p>
      </>
    );
  } else if (field.type === "address") {
    control = (
      <>
        <AddressAutocomplete id={id} value={value} onChange={onChange} onPick={onPick || (() => {})} picked={picked} invalid={!!error} />
        <p className="mt-1.5 text-[13px] text-muted-foreground">התחילו להקליד ובחרו מההצעות. אם הכתובת לא מופיעה, אפשר להשאיר אותה כפי שהקלדתם.</p>
      </>
    );
  } else if (field.type === "radio") {
    control = <RadioOptions id={id} value={value} options={field.options} onChange={onChange} invalid={!!error} />;
  } else if (field.type === "phone") {
    control = <PhoneInput id={id} value={value} onChange={onChange} invalid={!!error} />;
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
  const wide = field.type === "textarea" || field.type === "yesno" || field.type === "radio" || field.type === "lecturer" || field.type === "values" || field.type === "address";
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[14px] font-semibold text-foreground">
        <span>
          {field.label}
          {field.required && <span aria-hidden className="mr-1 text-[16px] font-bold text-destructive">*</span>}
        </span>
        {field.required && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">חובה</span>}
        {!field.required && field.type === "values" && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">מומלץ</span>}
      </label>
      {control}
      {error && <p className="mt-1 text-[13px] font-medium text-destructive">{error}</p>}
    </div>
  );
}