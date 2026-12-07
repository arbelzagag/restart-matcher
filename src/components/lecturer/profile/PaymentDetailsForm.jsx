import { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { SectionCard, SaveBar } from "@/components/lecturer/profile/ProfileSection";
import { Field, FIELD } from "@/components/lecturer/profile/ProfileFields";
import { BankBranchPicker } from "@/components/lecturer/profile/BankBranchPicker";
import { INVOICE_TYPES } from "@/lib/lecturer-enums";
import { digitsOnly } from "@/lib/input-sanitize";
import { bankFieldErrors } from "@/lib/schema/fields";

// פרטי תשלום — המרצה עורך בעצמו. השרת אוכף שרק המרצה יכול לשנות שדות אלה.
export function PaymentDetailsForm({ profile, saving, onSave }) {
  const [form, setForm] = useState(() => buildForm(profile));
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (dirtyRef.current) return; // אל תדרוס עריכה שטרם נשמרה
    setForm(buildForm(profile));
  }, [profile.account_holder, profile.bank_name, profile.bank_branch, profile.bank_branch_name, profile.bank_account_number, profile.invoice_type, profile.invoice_name, profile.business_id]);

  const set = (field, sanitize) => (event) => {
    const value = sanitize ? sanitize(event.target.value) : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
    setError("");
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    dirtyRef.current = true;
  };

  const patchBank = (values) => {
    setForm((prev) => ({ ...prev, ...values }));
    setSaved(false);
    setError("");
    setFieldErrors((prev) => ({ ...prev, bank_branch: undefined, bank_name: undefined }));
    dirtyRef.current = true;
  };

  const submit = async () => {
    if (saving) return;
    const nextErrors = bankFieldErrors(form);
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setError("");
      return;
    }
    setError("");
    try {
      await onSave({
        account_holder: form.account_holder.trim(),
        bank_name: form.bank_name.trim(),
        bank_branch: form.bank_branch.trim(),
        bank_branch_name: form.bank_branch_name.trim(),
        bank_account_number: form.bank_account_number.trim(),
        invoice_type: form.invoice_type,
        invoice_name: form.invoice_name.trim(),
        business_id: form.business_id.trim(),
      });
      setSaved(true);
      setFieldErrors({});
      dirtyRef.current = false;
    } catch (err) {
      setFieldErrors(err?.fieldErrors || {});
      if (err?.fieldErrors?._form) setError(err.fieldErrors._form);
    }
  };

  return (
    <div className="space-y-4">
      <SectionCard title="חשבון בנק" description="התשלום עבור הרצאות מועבר לחשבון הזה">
        <div className="grid gap-5">
          <Field label="שם בעל החשבון" error={fieldErrors.account_holder}>
            <input
              dir="rtl"
              value={form.account_holder}
              onChange={set("account_holder")}
              placeholder="השם שמופיע בחשבון הבנק"
              className={`${FIELD} text-right ${fieldErrors.account_holder ? "border-destructive" : ""}`}
            />
          </Field>
          <BankBranchPicker value={form} onChange={patchBank} disabled={saving} error={fieldErrors.bank_branch} />
          <Field label="מספר חשבון" error={fieldErrors.bank_account_number}>
            <input
              dir="ltr"
              inputMode="numeric"
              value={form.bank_account_number}
              onChange={set("bank_account_number", digitsOnly)}
              placeholder="0000000"
              className={`${FIELD} text-right ${fieldErrors.bank_account_number ? "border-destructive" : ""}`}
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="פרטי חשבונית / קבלה" description="למסמכי הנהלת החשבונות בסוף כל חודש">
        <div className="grid gap-5">
          <Field label="סוג עוסק" error={fieldErrors.invoice_type}>
            <select
              dir="rtl"
              value={form.invoice_type}
              onChange={set("invoice_type")}
              className={`${FIELD} cursor-pointer text-right ${fieldErrors.invoice_type ? "border-destructive" : ""}`}
            >
              <option value="">—</option>
              {INVOICE_TYPES.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <Field label="השם שיופיע בחשבונית" error={fieldErrors.invoice_name}>
            <input
              dir="rtl"
              value={form.invoice_name}
              onChange={set("invoice_name")}
              className={`${FIELD} text-right ${fieldErrors.invoice_name ? "border-destructive" : ""}`}
            />
          </Field>
          <Field label="עוסק / חברה (מספר)" error={fieldErrors.business_id} hint="ח.פ או ע.מ — ספרות בלבד">
            <input
              dir="ltr"
              inputMode="numeric"
              value={form.business_id}
              onChange={set("business_id", digitsOnly)}
              placeholder="000000000"
              className={`${FIELD} text-right ${fieldErrors.business_id ? "border-destructive" : ""}`}
            />
          </Field>
        </div>
      </SectionCard>

      {error && (
        <p className="flex items-center gap-1.5 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      )}

      <SaveBar onSave={submit} saving={saving} saved={saved} />
    </div>
  );
}

function buildForm(profile) {
  return {
    account_holder: profile.account_holder || "",
    bank_name: profile.bank_name || "",
    bank_branch: profile.bank_branch || "",
    bank_branch_name: profile.bank_branch_name || "",
    bank_account_number: profile.bank_account_number || "",
    invoice_type: profile.invoice_type || "",
    invoice_name: profile.invoice_name || "",
    business_id: profile.business_id || "",
  };
}

export default PaymentDetailsForm;