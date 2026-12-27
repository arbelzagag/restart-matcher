import { useEffect, useState } from "react";
import LecturerMultiSelect from "@/components/contact-form/LecturerMultiSelect";
import ValueChips from "@/components/contact-form/ValueChips";
import RadioOptions from "@/components/contact-form/RadioOptions";
import PhoneInput from "@/components/contact-form/PhoneInput";
import TimeSlotPicker from "@/components/contact-form/TimeSlotPicker";
import { ArrowLeft, Users } from "lucide-react";
import { isFieldRequired, isAddressField, MAX_VALUES } from "@/lib/contact-form-defaults";
import { hintFor, placeholderFor } from "@/lib/form-hints";
import { todayIL } from "@/lib/schedule-rules";

const INPUT =
  "w-full rounded-2xl border bg-card px-5 py-3 text-[16px] text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

// השלמה אוטומטית של הדפדפן לפרטי הקשר.
const AUTOCOMPLETE = { full_name: "name", email: "email", phone: "tel", org_name: "organization" };

// עמוד המרצים באתר הרשמי של RESTART.
const LECTURERS_URL = "https://restartglobal.org/%d7%94%d7%9e%d7%a1%d7%a2-%d7%97%d7%96%d7%a8%d7%94-%d7%9c%d7%97%d7%99%d7%99%d7%9d/";

const HTML_TYPE = { text: "text", phone: "tel", email: "email", date: "date", time: "time" };

export default function PublicFormField({ field: rawField, value, error, onChange, onPick, picked, lecturers = [], values = [], inRow = false }) {
  // מיקום ההרצאה — שדה טקסט חופשי, ללא חיבור למפות.
  const field = { ...rawField, required: isFieldRequired(rawField), type: isAddressField(rawField) ? "text" : rawField.type };
  // בשורה משותפת — גובה קבוע לשני השדות כדי שיהיו מיושרים.
  const cls = `${INPUT} ${error ? "border-destructive" : "border-border"} ${inRow ? "h-[52px]" : ""}`;
  const id = `f-${field.id}`;
  const hint = hintFor(rawField);
  // קישור השדה להסבר ולשגיאה — כדי שקוראי מסך יקריאו אותם.
  const aria = {
    "aria-invalid": !!error || undefined,
    "aria-required": field.required || undefined,
    "aria-describedby": [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined,
  };
  // כפתור (רשימה נפתחת / בחירת שעה) אינו תומך ב-aria-required.
  const ariaButton = { ...aria, "aria-required": undefined };
  const isRadio = field.type === "radio";
  // תאריכים שעברו אפורים בלוח — נקבע אחרי הטעינה, כדי שהעמוד מהשרת ומהדפדפן יהיו זהים.
  const [minDate, setMinDate] = useState(undefined);
  useEffect(() => setMinDate(todayIL()), []);
  let control;
  if (field.type === "textarea") {
    control = <textarea id={id} {...aria} rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={`${cls} resize-y`} />;
  } else if (field.type === "select") {
    control = (
      <select id={id} {...aria} value={value} onChange={(e) => onChange(e.target.value)} className={cls}>
        <option value="">בחירה…</option>
        {(field.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (field.type === "lecturer") {
    control = (
      <>
        <LecturerMultiSelect id={id} value={Array.isArray(value) ? value : []} lecturers={lecturers} onChange={onChange} invalid={!!error} aria={ariaButton} />
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
          בחירה של עד 3 מרצים עוזרת לנו מאוד, הבחירה משמשת לבדיקת זמינות והתאמה בלבד ואינה מהווה התחייבות לשיבוץ
        </p>
        <a
          href={LECTURERS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-2.5 flex items-center gap-3 rounded-2xl border border-primary/25 bg-accent/60 px-4 py-3 text-right transition-colors hover:border-primary/50 hover:bg-accent"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-foreground">הכירו את המרצים שלנו</span>
            <span className="block text-[13px] text-muted-foreground">סיפורים, נושאים ותמונות של כל המרצים, באתר של RESTART</span>
          </span>
          <ArrowLeft className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
        </a>
      </>
    );
  } else if (field.type === "values") {
    control = (
      <>
        <ValueChips id={id} value={Array.isArray(value) ? value : []} values={values} onChange={onChange} invalid={!!error} aria={ariaButton} />
        <p className="mt-1.5 text-[13px] text-muted-foreground">אפשר לבחור עד {MAX_VALUES} ערכים, זה יעזור לנו להתאים לכם את המרצה וההרצאה הנכונים</p>
      </>
    );
  } else if (field.type === "radio") {
    control = <RadioOptions id={id} value={value} options={field.options} onChange={onChange} invalid={!!error} aria={{ ...aria, "aria-labelledby": `${id}-label` }} />;
  } else if (field.type === "time") {
    control = <TimeSlotPicker id={id} value={value} onChange={onChange} invalid={!!error} className={cls} aria={ariaButton} />;
  } else if (field.type === "phone") {
    control = <PhoneInput id={id} value={value} onChange={onChange} invalid={!!error} aria={aria} />;
  } else if (field.type === "yesno") {
    control = (
      <div className="flex gap-2">
        {(field.options?.length ? field.options : ["כן", "לא"]).map((o) => (
          <button key={o} type="button" onClick={() => onChange(value === o ? "" : o)}
            className={`h-11 flex-1 rounded-xl border text-[15px] font-semibold transition-colors ${value === o ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent"}`}>
            {o}
          </button>
        ))}
      </div>
    );
  } else {
    control = <input id={id} {...aria} placeholder={placeholderFor(rawField)} autoComplete={AUTOCOMPLETE[rawField.maps_to]} type={HTML_TYPE[field.type] || "text"} min={field.type === "date" ? minDate : undefined} dir={field.type === "email" || field.type === "phone" ? "ltr" : undefined} value={value} onChange={(e) => onChange(e.target.value)} className={`${cls} ${field.type === "email" || field.type === "phone" ? "text-right" : ""}`} />;
  }
  return (
    <div className={inRow ? "flex h-full flex-col" : undefined}>
      <label id={`${id}-label`} htmlFor={isRadio ? undefined : id} className="mb-1.5 flex flex-wrap items-center gap-1.5 text-[14px] font-semibold text-foreground">
        <span>
          {field.label}
          {field.required && <span aria-hidden className="mr-1 text-[16px] font-bold text-destructive">*</span>}
        </span>
        {!field.required && (field.type === "values" || field.type === "lecturer") && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">מומלץ</span>}
      </label>
      {hint && <p id={`${id}-hint`} className="-mt-0.5 mb-2 text-[13px] leading-relaxed text-muted-foreground">{hint}</p>}
      {/* בשורה משותפת השדות נצמדים לתחתית, כך שהסברים באורך שונה לא מזיזים אותם */}
      <div className={inRow ? "mt-auto" : undefined}>
        {control}
        {error && <p id={`${id}-err`} role="alert" className="mt-1 text-[13px] font-medium text-destructive">{error}</p>}
      </div>
    </div>
  );
}