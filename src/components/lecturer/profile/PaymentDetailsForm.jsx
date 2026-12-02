import { useEffect, useState } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { SectionCard, SaveBar } from "@/components/lecturer/profile/ProfileSection";
import { SelectField, TextField } from "@/components/lecturer/profile/ProfileFields";
import { BankBranchPicker } from "@/components/lecturer/profile/BankBranchPicker";
import { digitsOnly } from "@/lib/input-sanitize";

const INVOICE_TYPES = ["", "עוסק פטור", "עוסק מורשה", "חברה"];

const EMPTY = {
  account_holder: "",
  bank_name: "",
  bank_branch: "",
  bank_branch_name: "",
  bank_account_number: "",
  invoice_type: "",
  invoice_name: "",
  business_id: "",
};

// פרטי תשלום — מופרדים מהפרופיל המקצועי, ונשמרים רק עבור התשלום והנהלת החשבונות.
export function PaymentDetailsForm({ profile, saving, onSave }) {
  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm({
      account_holder: profile.account_holder || "",
      bank_name: profile.bank_name || "",
      bank_branch: profile.bank_branch || "",
      bank_branch_name: profile.bank_branch_name || "",
      bank_account_number: profile.bank_account_number || "",
      invoice_type: profile.invoice_type || "",
      invoice_name: profile.invoice_name || "",
      business_id: profile.business_id || "",
    });
  }, [
    profile.account_holder,
    profile.bank_name,
    profile.bank_branch,
    profile.bank_branch_name,
    profile.bank_account_number,
    profile.invoice_type,
    profile.invoice_name,
    profile.business_id,
  ]);

  const patch = (values) => {
    setForm((prev) => ({ ...prev, ...values }));
    setSaved(false);
    setError("");
    setErrors((prev) => ({ ...prev, ...Object.fromEntries(Object.keys(values).map((k) => [k, undefined])) }));
  };

  const set = (key, sanitize) => (event) => patch({ [key]: sanitize ? sanitize(event.target.value) : event.target.value });

  const submit = async () => {
    if (saving) return;
    if (form.bank_name && !form.bank_branch) {
      return setError("נשמח שתבחרו את הסניף מתוך הרשימה");
    }
    setError("");
    try {
      await onSave({
        account_holder: form.account_holder.trim(),
        bank_name: form.bank_name,
        bank_branch: form.bank_branch.trim(),
        bank_branch_name: form.bank_branch_name.trim(),
        bank_account_number: form.bank_account_number.replace(/[^0-9]/g, ""),
        invoice_type: form.invoice_type,
        invoice_name: form.invoice_name.trim(),
        business_id: form.business_id.trim(),
      });
      setSaved(true);
      setErrors({});
    } catch (err) {
      const fe = err?.fieldErrors || {};
      setErrors(fe);
      const bankError = fe.bank_name || fe.bank_branch || fe.bank_branch_name;
      if (fe._form || bankError) setError(fe._form || bankError);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-muted/60 p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-primary">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <p className="text-right text-[13px] leading-6 text-muted-foreground">
          הפרטים האלה משמשים להעברת התשלום ולמסמכי הנהלת חשבונות בלבד, והגישה אליהם מוגבלת לצוות המורשה
        </p>
      </div>

      <SectionCard title="חשבון בנק" description="התשלום עבור הרצאות מועבר לחשבון הזה">
        <div className="grid gap-4">
          <TextField
            label="שם בעל החשבון"
            error={errors.account_holder}
            value={form.account_holder}
            onChange={set("account_holder")}
          />

          <BankBranchPicker
            value={form}
            onChange={patch}
            disabled={saving}
          />

          <TextField
            label="מספר חשבון"
            error={errors.bank_account_number}
            className="sm:max-w-md sm:ml-auto"
            inputMode="numeric"
            inputDir="rtl"
            value={form.bank_account_number}
            onChange={set("bank_account_number", digitsOnly)}
          />
        </div>
      </SectionCard>

      <SectionCard title="פרטי חשבונית / קבלה" description="למסמכי הנהלת החשבונות בסוף כל חודש">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="סוג עוסק"
            error={errors.invoice_type}
            options={INVOICE_TYPES}
            value={form.invoice_type}
            onChange={set("invoice_type")}
          />
          <TextField
            label="ח.פ / ע.מ"
            error={errors.business_id}
            inputMode="numeric"
            inputDir="rtl"
            value={form.business_id}
            onChange={set("business_id", digitsOnly)}
          />
          <TextField
            label="השם שיופיע בחשבונית"
            error={errors.invoice_name}
            className="sm:col-span-2"
            value={form.invoice_name}
            onChange={set("invoice_name")}
          />
        </div>

        {error && (
          <p className="mt-4 flex items-center gap-1.5 text-sm text-destructive">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        )}

        <SaveBar onSave={submit} saving={saving} saved={saved} />
      </SectionCard>
    </div>
  );
}

export default PaymentDetailsForm;