import { useState } from "react";
import { Loader2, Save, X } from "lucide-react";

// טופס עריכת כל פרטי המרצה — אדמין בלבד.
export function LecturerProfileEdit({ record, sample, onSave, onCancel }) {
  const [form, setForm] = useState(() => buildForm(record, sample));
  const [saving, setSaving] = useState(false);

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave(buildPatch(form));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <EditSection title="פרטים אישיים">
        <EditField label="שם מלא">
          <input className={inputCls} value={form.full_name} onChange={(e) => set("full_name", e.target.value)} required />
        </EditField>
        <EditField label="טלפון">
          <input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </EditField>
        <EditField label="אימייל">
          <input className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} />
        </EditField>
        <EditField label="דירוג (1–5)">
          <input type="number" step="0.1" min="0" max="5" className={inputCls} value={form.rating} onChange={(e) => set("rating", e.target.value)} />
        </EditField>
        <EditField label="הרצאות שבוצעו">
          <input type="number" min="0" className={inputCls} value={form.lectures_done} onChange={(e) => set("lectures_done", e.target.value)} />
        </EditField>
        <EditField label="שלב">
          <select className={inputCls} value={form.stage} onChange={(e) => set("stage", e.target.value)}>
            <option value="מרצה מתחיל">מרצה מתחיל</option>
            <option value="מרצה">מרצה</option>
            <option value="מרצה בכיר">מרצה בכיר</option>
          </select>
        </EditField>
      </EditSection>

      <EditSection title="פרטים מקצועיים">
        <EditField label="ביו" full>
          <textarea rows={3} className={inputCls} value={form.bio} onChange={(e) => set("bio", e.target.value)} />
        </EditField>
        <EditField label="נושאים (מופרדים בפסיק)">
          <input className={inputCls} value={form.topics} onChange={(e) => set("topics", e.target.value)} />
        </EditField>
        <EditField label="אופני הרצאה (מופרדים בפסיק)">
          <input className={inputCls} value={form.lecture_modes} onChange={(e) => set("lecture_modes", e.target.value)} />
        </EditField>
        <EditField label="אזורים (מופרדים בפסיק)">
          <input className={inputCls} value={form.regions} onChange={(e) => set("regions", e.target.value)} />
        </EditField>
        <EditField label="שפות (מופרדות בפסיק)">
          <input className={inputCls} value={form.languages} onChange={(e) => set("languages", e.target.value)} />
        </EditField>
        <EditField label="משך מומלץ (דקות)">
          <input type="number" min="15" max="240" className={inputCls} value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} />
        </EditField>
      </EditSection>

      <EditSection title="פרטי תשלום וחשבונית">
        <EditField label="בעל החשבון">
          <input className={inputCls} value={form.account_holder} onChange={(e) => set("account_holder", e.target.value)} />
        </EditField>
        <EditField label="בנק">
          <input className={inputCls} value={form.bank_name} onChange={(e) => set("bank_name", e.target.value)} />
        </EditField>
        <EditField label="מספר סניף">
          <input className={inputCls} value={form.bank_branch} onChange={(e) => set("bank_branch", e.target.value)} />
        </EditField>
        <EditField label="שם סניף">
          <input className={inputCls} value={form.bank_branch_name} onChange={(e) => set("bank_branch_name", e.target.value)} />
        </EditField>
        <EditField label="מספר חשבון">
          <input className={inputCls} value={form.bank_account_number} onChange={(e) => set("bank_account_number", e.target.value)} />
        </EditField>
        <EditField label="סוג חשבונית">
          <input className={inputCls} value={form.invoice_type} onChange={(e) => set("invoice_type", e.target.value)} placeholder="חשבונית עסקאה / חשבונית מס קבלה" />
        </EditField>
        <EditField label="שם לחשבונית">
          <input className={inputCls} value={form.invoice_name} onChange={(e) => set("invoice_name", e.target.value)} />
        </EditField>
        <EditField label="עוסק/חברה (מספר)">
          <input className={inputCls} value={form.business_id} onChange={(e) => set("business_id", e.target.value)} />
        </EditField>
      </EditSection>

      <div className="sticky bottom-4 z-10 flex justify-end gap-3 rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
        <button type="button" onClick={onCancel} className="btn-ghost">
          <X className="h-4 w-4" /> ביטול
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          שמירה
        </button>
      </div>
    </form>
  );
}

const inputCls =
  "w-full rounded-[8px] border border-border bg-background px-3 py-2 text-[15px] text-foreground outline-none transition-colors focus:border-primary";

function EditSection({ title, children }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-4 text-[16px] font-bold text-foreground">{title}</h2>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function EditField({ label, children, full }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="mb-1 block text-[13px] font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

function buildForm(record, sample) {
  const arrToStr = (a) => (Array.isArray(a) ? a.join(", ") : "");
  return {
    full_name: record?.full_name || sample?.name || "",
    phone: record?.phone || sample?.phone || "",
    email: record?.email || sample?.email || "",
    rating: record?.rating ?? sample?.rating ?? "",
    lectures_done: record?.lectures_done ?? sample?.lecturesDone ?? "",
    stage: record?.stage || sample?.stage || "מרצה",
    bio: record?.bio || "",
    topics: arrToStr(record?.topics) || arrToStr(sample?.topics) || "",
    lecture_modes: arrToStr(record?.lecture_modes),
    regions: arrToStr(record?.regions),
    languages: arrToStr(record?.languages),
    duration_minutes: record?.duration_minutes ?? "",
    account_holder: record?.account_holder || "",
    bank_name: record?.bank_name || "",
    bank_branch: record?.bank_branch || "",
    bank_branch_name: record?.bank_branch_name || "",
    bank_account_number: record?.bank_account_number || "",
    invoice_type: record?.invoice_type || "",
    invoice_name: record?.invoice_name || "",
    business_id: record?.business_id || "",
  };
}

function buildPatch(form) {
  const toArr = (s) =>
    String(s || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  const toNum = (s) => {
    const n = Number(s);
    return isNaN(n) || s === "" ? null : n;
  };
  return {
    full_name: form.full_name.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    rating: toNum(form.rating),
    lectures_done: toNum(form.lectures_done),
    stage: form.stage,
    bio: form.bio.trim(),
    topics: toArr(form.topics),
    lecture_modes: toArr(form.lecture_modes),
    regions: toArr(form.regions),
    languages: toArr(form.languages),
    duration_minutes: toNum(form.duration_minutes),
    account_holder: form.account_holder.trim(),
    bank_name: form.bank_name.trim(),
    bank_branch: form.bank_branch.trim(),
    bank_branch_name: form.bank_branch_name.trim(),
    bank_account_number: form.bank_account_number.trim(),
    invoice_type: form.invoice_type.trim(),
    invoice_name: form.invoice_name.trim(),
    business_id: form.business_id.trim(),
  };
}

export default LecturerProfileEdit;