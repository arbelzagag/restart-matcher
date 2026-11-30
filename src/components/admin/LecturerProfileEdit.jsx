import { useState, useEffect, useRef } from "react";
import { ChipSelect } from "@/components/lecturer/profile/ChipSelect";
import { EditSection, EditField, SaveStatus, inputCls } from "@/components/admin/LecturerEditParts";
import AutoTextarea from "@/components/AutoTextarea";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, LECTURER_STAGES, toLabels, toKeysStrict } from "@/lib/lecturer-enums";

const labelsOf = (list) => list.map((o) => o.label);

// טופס עריכת פרטי המרצה — אדמין בלבד, שמירה אוטומטית בדבאונס 800ms. השרת אוכף את כללי הסכמה.
export function LecturerProfileEdit({ record, sample, onSave, onCancel }) {
  const [form, setForm] = useState(() => buildForm(record, sample));
  const [status, setStatus] = useState("idle"); // idle | saving | saved | error
  const [errors, setErrors] = useState({});
  const initialRef = useRef(JSON.stringify(form));
  const timerRef = useRef(null);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };
  const text = (field) => ({ className: inputCls, value: form[field], "aria-invalid": !!errors[field], onChange: (e) => set(field, e.target.value) });

  useEffect(() => {
    const snapshot = JSON.stringify(form);
    if (snapshot === initialRef.current) return;
    setStatus("saving");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      try {
        await onSave(buildPatch(form));
        initialRef.current = snapshot;
        setErrors({});
        setStatus("saved");
      } catch (err) {
        setErrors(err?.fieldErrors || { _form: "השמירה נכשלה — נסה שוב" });
        setStatus("error");
      }
    }, 800);
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);

  return (
    <div className="mt-6 space-y-4">
      <SaveStatus status={status} />
      {errors._form && <p role="alert" className="text-[13px] font-medium text-destructive">{errors._form}</p>}
      <EditSection title="פרטים אישיים">
        <EditField label="שם מלא" error={errors.full_name}><input {...text("full_name")} /></EditField>
        <EditField label="טלפון" error={errors.phone}><input dir="ltr" {...text("phone")} placeholder="050-1234567" /></EditField>
        <EditField label="אימייל" error={errors.email}><input dir="ltr" {...text("email")} /></EditField>
        <EditField label="שלב" error={errors.lecturer_stage}>
          <select {...text("lecturer_stage")}>
            {LECTURER_STAGES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </EditField>
      </EditSection>

      <EditSection title="פרטים מקצועיים">
        <EditField label="ביו" full error={errors.bio}><AutoTextarea minRows={3} {...text("bio")} /></EditField>
        <EditField label="אופני הרצאה" full error={errors.lecture_modes}>
          <ChipSelect options={labelsOf(LECTURE_MODES)} value={form.lecture_modes} onChange={(v) => set("lecture_modes", v)} />
        </EditField>
        <EditField label="אזורים" full error={errors.regions}>
          <ChipSelect options={labelsOf(REGIONS)} value={form.regions} onChange={(v) => set("regions", v)} />
        </EditField>
        <EditField label="שפות" full error={errors.languages}>
          <ChipSelect options={labelsOf(LANGUAGES)} value={form.languages} onChange={(v) => set("languages", v)} />
        </EditField>
      </EditSection>

      <EditSection title="פרטי תשלום וחשבונית">
        <EditField label="בעל החשבון" error={errors.account_holder}><input {...text("account_holder")} /></EditField>
        <EditField label="בנק" error={errors.bank_name}><input {...text("bank_name")} /></EditField>
        <EditField label="מספר סניף" error={errors.bank_branch}><input {...text("bank_branch")} /></EditField>
        <EditField label="שם סניף" error={errors.bank_branch_name}><input {...text("bank_branch_name")} /></EditField>
        <EditField label="מספר חשבון" error={errors.bank_account_number}><input {...text("bank_account_number")} /></EditField>
        <EditField label="סוג חשבונית" error={errors.invoice_type}>
          <select {...text("invoice_type")}>
            <option value="">—</option>
            {INVOICE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </EditField>
        <EditField label="שם לחשבונית" error={errors.invoice_name}><input {...text("invoice_name")} /></EditField>
        <EditField label="עוסק/חברה (מספר)" error={errors.business_id}><input {...text("business_id")} /></EditField>
      </EditSection>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <SaveStatus status={status} />
        <button type="button" onClick={onCancel} className="btn-ghost">סיום עריכה</button>
      </div>
    </div>
  );
}

const TEXT_FIELDS = [
  "full_name", "phone", "email", "lecturer_stage", "bio", "account_holder", "bank_name", "bank_branch",
  "bank_branch_name", "bank_account_number", "invoice_type", "invoice_name", "business_id",
];

function buildForm(record, sample) {
  const form = Object.fromEntries(TEXT_FIELDS.map((f) => [f, record?.[f] || ""]));
  form.full_name ||= sample?.name || "";
  form.phone ||= sample?.phone || "";
  form.email ||= sample?.email || "";
  form.lecturer_stage ||= "new";
  form.lecture_modes = toLabels(LECTURE_MODES, record?.lecture_modes);
  form.regions = toLabels(REGIONS, record?.regions);
  form.languages = toLabels(LANGUAGES, record?.languages);
  return form;
}

function buildPatch(form) {
  const patch = Object.fromEntries(TEXT_FIELDS.map((f) => [f, form[f]]));
  patch.lecture_modes = toKeysStrict(LECTURE_MODES, form.lecture_modes);
  patch.regions = toKeysStrict(REGIONS, form.regions);
  patch.languages = toKeysStrict(LANGUAGES, form.languages);
  return patch;
}

export default LecturerProfileEdit;