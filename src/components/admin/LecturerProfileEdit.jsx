import { useState, useEffect, useRef } from "react";
import { ChipSelect } from "@/components/lecturer/profile/ChipSelect";
import { EditSection, EditField, SaveStatus, inputCls } from "@/components/admin/LecturerEditParts";
import CustomFieldsEdit from "@/components/admin/custom-fields/CustomFieldsEdit";
import AutoTextarea from "@/components/AutoTextarea";
import { LECTURE_MODES, REGIONS, LANGUAGES, LECTURER_STAGES, toLabels, toKeysStrict } from "@/lib/lecturer-enums";
import { digitsOnly, asciiOnly } from "@/lib/input-sanitize";

const labelsOf = (list) => list.map((o) => o.label);

// טופס עריכת פרטי המרצה — אדמין בלבד, שמירה אוטומטית בדבאונס 800ms. השרת אוכף את כללי הסכמה.
// פרטים אישיים ומקצועיים נשמרים מיד ומסונכרנים עם המרצה. פרטי בנק נשלחים כבקשה לאישור המרצה.
export function LecturerProfileEdit({ record, sample, onSave, onCancel, custom }) {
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
  const digits = (field) => ({ ...text(field), inputMode: "numeric", onChange: (e) => set(field, digitsOnly(e.target.value)) });
  const ascii = (field) => ({ ...text(field), onChange: (e) => set(field, asciiOnly(e.target.value)) });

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
        <EditField label="טלפון" error={errors.phone}><input dir="ltr" {...digits("phone")} placeholder="0501234567" /></EditField>
        <EditField label="אימייל" error={errors.email}><input dir="ltr" {...ascii("email")} /></EditField>
        <EditField label="סטטוס" error={errors.lecturer_stage}>
          <select {...text("lecturer_stage")}>
            {LECTURER_STAGES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </EditField>
        {record?.id && <CustomFieldsEdit section="personal" recordId={record.id} custom={custom} />}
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
        {record?.id && <CustomFieldsEdit section="professional" recordId={record.id} custom={custom} />}
      </EditSection>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <SaveStatus status={status} />
        <button type="button" onClick={onCancel} className="btn-ghost">סיום עריכה</button>
      </div>
    </div>
  );
}

// פרטי בנק אינם נכללים כאן — המרצה עורך אותם בעצמו בפרופיל שלו; האדמין רואה לקריאה בלבד.
const TEXT_FIELDS = [
  "full_name", "phone", "email", "lecturer_stage", "bio",
];

function buildForm(record, sample) {
  const form = Object.fromEntries(TEXT_FIELDS.map((f) => [f, record?.[f] || ""]));
  form.full_name ||= sample?.name || "";
  form.phone ||= sample?.phone || "";
  form.email ||= sample?.email || "";
  form.lecturer_stage ||= "onboarding";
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