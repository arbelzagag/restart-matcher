// סעיף פרטי תשלום בעריכת אדמין — לא נשמר ישירות, אלא נשלח כבקשת עדכון למרצה לאישורו.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send, Clock, CheckCircle2, XCircle } from "lucide-react";
import { adminRequestBankUpdate } from "@/lib/data-fns";
import { INVOICE_TYPES } from "@/lib/lecturer-enums";
import { EditSection, EditField, inputCls } from "@/components/admin/LecturerEditParts";
import { BankBranchPicker } from "@/components/lecturer/profile/BankBranchPicker";
import { unwrap } from "@/lib/schema/client";
import { digitsOnly } from "@/lib/input-sanitize";
import { bankFieldErrors } from "@/lib/schema/fields";

const BANK_FIELDS = [
  "account_holder", "bank_name", "bank_branch", "bank_branch_name",
  "bank_account_number", "invoice_type", "invoice_name", "business_id",
];

const emptyForm = (record) =>
  Object.fromEntries(BANK_FIELDS.map((f) => [f, record?.[f] || ""]));

export function BankUpdateRequestSection({ record, pendingRequest, onSent }) {
  const sendRequest = useServerFn(adminRequestBankUpdate);
  const [form, setForm] = useState(() => emptyForm(record));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => { setForm(emptyForm(record)); setFieldErrors({}); }, [record]);

  const set = (field, sanitize) => (e) => {
    setForm((f) => ({ ...f, [field]: sanitize ? sanitize(e.target.value) : e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setError("");
  };
  const patchForm = (values) => {
    setForm((f) => ({ ...f, ...values }));
    setFieldErrors((prev) => ({ ...prev, bank_branch: undefined, bank_name: undefined }));
    setError("");
  };

  const submit = async () => {
    if (saving) return;
    const nextErrors = bankFieldErrors(form);
    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setError("");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await unwrap(await sendRequest({ data: { lecturer_id: record.id, ...form } }));
      setFieldErrors({});
      onSent?.();
    } catch (err) {
      setFieldErrors(err?.fieldErrors || {});
      setError(err?.fieldErrors?._form || (err?.fieldErrors ? "" : err?.message || "שליחת הבקשה נכשלה — נסה שוב"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      {pendingRequest && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="text-[13px] leading-6 text-amber-900">
            <p className="font-semibold">יש בקשת עדכון בנק ממתינה לאישור המרצה</p>
            <p className="mt-0.5 text-amber-800">
              בעל חשבון: {pendingRequest.account_holder || "—"} · בנק: {pendingRequest.bank_name || "—"} · חשבון: {pendingRequest.bank_account_number || "—"}
            </p>
            <p className="mt-0.5 text-amber-700">שליחת בקשה חדשה תחליף את הבקשה הממתינה</p>
          </div>
        </div>
      )}

      <EditSection title="פרטי תשלום וחשבונית — בקשת עדכון למרצה">
        <EditField label="בעל החשבון" full><input className={inputCls} value={form.account_holder} onChange={set("account_holder")} /></EditField>
        <div className="sm:col-span-2">
          <BankBranchPicker value={form} onChange={patchForm} disabled={saving} error={fieldErrors.bank_branch} />
        </div>
        <EditField label="מספר חשבון" error={fieldErrors.bank_account_number}><input className={inputCls} inputMode="numeric" aria-invalid={!!fieldErrors.bank_account_number} value={form.bank_account_number} onChange={set("bank_account_number", digitsOnly)} /></EditField>
        <EditField label="סוג חשבונית">
          <select className={inputCls} value={form.invoice_type} onChange={set("invoice_type")}>
            <option value="">—</option>
            {INVOICE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </EditField>
        <EditField label="שם לחשבונית"><input className={inputCls} value={form.invoice_name} onChange={set("invoice_name")} /></EditField>
        <EditField label="עוסק/חברה (מספר)" error={fieldErrors.business_id}><input className={inputCls} inputMode="numeric" aria-invalid={!!fieldErrors.business_id} value={form.business_id} onChange={set("business_id", digitsOnly)} /></EditField>
        <div className="sm:col-span-2">
          <p className="mb-2 text-[12px] text-muted-foreground">
            שינוי פרטי בנק נשלח כבקשה למרצה ויאושו רק לאחר הסכמתו, פרטים אישיים ומקצועיים נשמרים מיד ומסונכרנים עם המרצה
          </p>
          <button type="button" onClick={submit} disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            שלח בקשת עדכון למרצה
          </button>
          {error && <p role="alert" className="mt-2 text-[12px] font-medium text-destructive">{error}</p>}
        </div>
      </EditSection>
    </div>
  );
}

// חיווי סטטוס הבקשה האחרונה בתצוגת הפרופיל (לא בעריכה).
export function BankRequestStatusBadge({ request }) {
  if (!request) return null;
  const map = {
    pending: { icon: Clock, text: "בקשת עדכון בנק ממתינה לאישור", cls: "text-amber-600 border-amber-200 bg-amber-50" },
    approved: { icon: CheckCircle2, text: "בקשת עדכון בנק אושרה", cls: "text-green-600 border-green-200 bg-green-50" },
    rejected: { icon: XCircle, text: "בקשת עדכון בנק נדחתה", cls: "text-red-600 border-red-200 bg-red-50" },
  };
  const m = map[request.request_status];
  if (!m) return null;
  const Icon = m.icon;
  return (
    <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] ${m.cls}`}>
      <Icon className="h-4 w-4" />
      <span>{m.text}</span>
    </div>
  );
}

export default BankUpdateRequestSection;