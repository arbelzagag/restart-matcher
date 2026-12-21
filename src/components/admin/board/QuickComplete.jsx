import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import SignalText from "@/components/SignalText";
import FieldInput from "@/components/admin/inquiry/FieldInput";
import ClientValuesEditor from "@/components/admin/inquiry/ClientValuesEditor";
import { formFromView, missingOf, excludedOf, isFilled, formatErrorsOf, inquiryErrorsOf, FIELD_KEYS, VALUES_KEY } from "@/lib/inquiry";
import { stopProps } from "./BoardPopover";
import { useBoardActions } from "./useBoardActions";

// ״נדרש להשלמה״ בכרטיס — לחיצה פותחת חלון קטן: תקציר הלקוח ורק הפרטים החסרים, בלי להיכנס לפנייה.
export default function QuickComplete({ o, missing, onOpen }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="min-w-0" {...stopProps}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            // הפירוט לא מוצג בכרטיס (עומס) — רק בחלון, ובריחוף או לקורא מסך.
            title={missing.value}
            aria-label={`${missing.label}: ${missing.value}`}
            className="max-w-full rounded-sm text-start underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <SignalText tone="blocking" icon={AlertTriangle} className="max-w-full">
              {missing.label}
            </SignalText>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={6}
          collisionPadding={12}
          dir="rtl"
          className="max-h-[var(--radix-popover-content-available-height)] w-[340px] max-w-[calc(100vw-24px)] overflow-y-auto p-4"
          {...stopProps}
        >
          <CompleteForm o={o} onOpen={onOpen} onDone={() => setOpen(false)} />
        </PopoverContent>
      </Popover>
    </span>
  );
}

function CompleteForm({ o, onOpen, onDone }) {
  const { saveMissing } = useBoardActions();
  // רשימת השדות נקבעת בפתיחה, כדי ששדה לא ייעלם תוך כדי הקלדה.
  const [fields] = useState(() => missingOf(formFromView(o), o.confirmedFields, excludedOf(o.intakeRequired)));
  // רק מה שהשתנה כאן — יתר הפרטים נשמרים כפי שהם בפנייה.
  const [edits, setEdits] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const saved = formFromView(o);
  const form = { ...saved, ...edits };
  // בהרצאה וירטואלית אין צורך במיקום.
  const shown = fields.filter((f) => !(f.key === "location" && form.format === "virtual"));
  const canSave = shown.some((f) => (f.key === VALUES_KEY ? form.valueIds.length > 0 : isFilled(form, f.key)));
  const set = (key, value) => {
    setEdits((p) => ({ ...p, [key]: value }));
    setErrors((p) => ({ ...p, [key]: undefined, _form: undefined }));
  };
  const save = async (e) => {
    e.preventDefault();
    if (busy || !canSave) return;
    const format = formatErrorsOf(form);
    if (Object.keys(format).length) return setErrors(format);
    setBusy(true);
    const verify = shown.map((f) => f.key).filter((k) => FIELD_KEYS.includes(k) && isFilled(form, k));
    const res = await saveMissing(o, { ...form, confirmed: o.confirmedFields || [], verify });
    setBusy(false);
    if (res.ok) return onDone();
    setErrors(inquiryErrorsOf(res.errors));
  };
  // שגיאה בפרט שלא מוצג כאן (למשל אימייל לא תקין) — בשורה אחת בתחתית.
  const otherError = Object.entries(errors).find(([k, msg]) => msg && !shown.some((f) => f.key === k))?.[1];
  // פרט שכבר מלא אבל עוד לא אושר — הסבר אחד לכל החלון.
  const prefilled = shown.some((f) => f.key !== VALUES_KEY && isFilled(saved, f.key));
  const name = o.org || o.contact || "פנייה";
  const summary = [o.org ? o.contact : null, o.contactPhone, o.requestedTopic].filter(Boolean);

  return (
    <form onSubmit={save} noValidate>
      <div className="truncate text-[15px] font-semibold text-board-ink">{name}</div>
      {summary.length > 0 && (
        <div className="mt-0.5 text-[12.5px] leading-snug text-board-muted">
          {summary.map((s, i) => <span key={i}>{i > 0 && " · "}<bdi dir={s === o.contactPhone ? "ltr" : undefined}>{s}</bdi></span>)}
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
        {shown.map((f) => {
          const wide = f.key === VALUES_KEY || ["choice", "textarea"].includes(f.type) || ["location", "orgName", "contactName"].includes(f.key);
          const input = f.key === VALUES_KEY
            ? <div className="pt-1"><ClientValuesEditor value={form.valueIds} onChange={(v) => set(VALUES_KEY, v)} /></div>
            : <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} invalid={!!errors[f.key]} />;
          const Wrap = f.key === VALUES_KEY || f.type === "choice" ? "div" : "label";
          return (
            <Wrap key={f.key} className={`block min-w-0 ${wide ? "col-span-2" : ""}`}>
              <span className="text-[12px] font-semibold text-board-muted">{f.label}</span>
              {input}
              {errors[f.key] && <span role="alert" className="mt-0.5 block text-[12px] font-medium text-destructive">{errors[f.key]}</span>}
            </Wrap>
          );
        })}
      </div>
      {otherError && <p role="alert" className="mt-2 text-[12px] font-medium text-destructive">{otherError}</p>}
      {prefilled && <p className="mt-3 text-[12px] text-board-muted">מה שכבר מלא יאושר בשמירה</p>}
      <div className="mt-3 flex items-center justify-between gap-3">
        <button type="submit" disabled={busy || !canSave} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-5 text-[13px] font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          שמירה
        </button>
        <button type="button" onClick={onOpen} className="rounded-sm text-[13px] font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          לפנייה המלאה ←
        </button>
      </div>
    </form>
  );
}
