// טופס עריכת פרטי לקוח — שם, פרטי קשר, ח.פ, סוג ארגון ותחום עיסוק.
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Check } from "lucide-react";
import { adminSaveRecord } from "@/lib/data-fns";
import { optionsOf } from "@/lib/enum-labels";
import { toast } from "sonner";

export function AccountEditDialog({ open, onClose, account, onSaved }) {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !account) return;
    setForm({
      account_name: account.account_name || "",
      phone: account.phone || "",
      email: account.email || "",
      address: account.address || "",
      registration_number: account.registration_number || "",
      registration_number_type: account.registration_number_type || "company_id",
      customer_type: account.customer_type || "organization",
      account_category: account.account_category || "",
      industry: account.industry || [],
      website_domain: account.website_domain || "",
      internal_notes: account.internal_notes || "",
    });
  }, [open, account]);

  if (!form) return null;

  const set = (key, val) => setForm((p) => ({ ...p, [key]: val }));
  const toggleIndustry = (val) =>
    setForm((p) => ({
      ...p,
      industry: p.industry.includes(val) ? p.industry.filter((x) => x !== val) : [...p.industry, val],
    }));

  const handleSave = async () => {
    if (!form.account_name.trim()) {
      toast.error("שם הלקוח נדרש");
      return;
    }
    setSaving(true);
    try {
      const res = await adminSaveRecord({ data: { entity: "Account", id: account.id, data: form } });
      if (!res.ok) {
        toast.error("שגיאה בשמירה", { description: Object.values(res.errors || {})[0] });
        setSaving(false);
        return;
      }
      toast.success("פרטי הלקוח עודכנו");
      setSaving(false);
      onSaved(res.record);
      onClose();
    } catch (e) {
      toast.error("שגיאה בשמירה", { description: e.message });
      setSaving(false);
    }
  };

  const customerTypes = optionsOf("customer_type");
  const regTypes = optionsOf("registration_number_type");
  const categories = optionsOf("account_category");
  const industries = optionsOf("industry");

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-[620px] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right text-xl">עדכון פרטי לקוח</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <Field label="שם הארגון / הלקוח" required>
            <Input value={form.account_name} onChange={(e) => set("account_name", e.target.value)} className="h-10" />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="טלפון">
              <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} dir="ltr" className="h-10" />
            </Field>
            <Field label="אימייל">
              <Input value={form.email} onChange={(e) => set("email", e.target.value)} dir="ltr" className="h-10" />
            </Field>
          </div>

          <Field label="כתובת">
            <Input value={form.address} onChange={(e) => set("address", e.target.value)} className="h-10" />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="מספר רישום (ח.פ / ת.ז)">
              <Input value={form.registration_number} onChange={(e) => set("registration_number", e.target.value)} className="h-10" />
            </Field>
            <Field label="סוג מספר רישום">
              <Select value={form.registration_number_type} onChange={(v) => set("registration_number_type", v)} options={regTypes} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="פרטי / חברה">
              <Select value={form.customer_type} onChange={(v) => set("customer_type", v)} options={customerTypes} />
            </Field>
            <Field label="סוג ארגון">
              <Select
                value={form.account_category}
                onChange={(v) => set("account_category", v)}
                options={[{ value: "", label: "— ללא —" }, ...categories]}
              />
            </Field>
          </div>

          <Field label="תחום עיסוק (ניתן לבחור מספר)">
            <div className="flex flex-wrap gap-2">
              {industries.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleIndustry(opt.value)}
                  className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-all ${
                    form.industry.includes(opt.value)
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="אתר אינטרנט">
            <Input value={form.website_domain} onChange={(e) => set("website_domain", e.target.value)} dir="ltr" className="h-10" />
          </Field>

          <Field label="הערות פנימיות">
            <textarea
              value={form.internal_notes}
              onChange={(e) => set("internal_notes", e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </Field>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-ghost flex-1">ביטול</button>
            <button onClick={handleSave} disabled={saving} className="btn-primary flex-[2]">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              {saving ? "שומר…" : "שמירת שינויים"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, required, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[13px] text-muted-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export default AccountEditDialog;