// טופס עריכת פרטי לקוח — אימות בעת יציאה, שמירה מיידית, קידומת מדינה לטלפון.
import { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, AlertCircle, Loader2 } from "lucide-react";
import { adminSaveRecord } from "@/lib/data-fns";
import { optionsOf, labelOf } from "@/lib/enum-labels";
import { COUNTRY_CODES, validateEmail, validatePhone, validateWebsite, normalizeWebsite, splitPhone, joinPhone } from "@/lib/account-validation";
import { toast } from "sonner";
import { actionErrorText } from "@/lib/action-error";

const TEXT_FIELDS = ["account_name", "email", "address", "registration_number", "website_domain"];

export function AccountEditDialog({ open, onClose, account, onSaved }) {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const savedRef = useRef(null);

  useEffect(() => {
    if (!open || !account) return;
    const { prefix, local } = splitPhone(account.phone);
    const base = {
      account_name: account.account_name || "",
      phone: account.phone || "",
      phonePrefix: prefix,
      phoneLocal: local,
      email: account.email || "",
      address: account.address || "",
      registration_number: account.registration_number || "",
      registration_number_type: account.registration_number_type || "company_id",
      customer_type: account.customer_type || "organization",
      account_category: account.account_category || "",
      industry: account.industry || [],
      website_domain: account.website_domain || "",
      internal_notes: account.internal_notes || "",
    };
    setForm(base);
    setErrors({});
    setSaveState("idle");
    savedRef.current = { ...base };
  }, [open, account]);

  const set = useCallback((key, val) => {
    setForm((p) => (p ? { ...p, [key]: val } : p));
  }, []);

  const toggleIndustry = (val) =>
    setForm((p) => ({
      ...p,
      industry: p.industry.includes(val) ? p.industry.filter((x) => x !== val) : [...p.industry, val],
    }));

  // בונה את נתוני השמירה: לשדות עם שגיאה — מחזיר את הערך השמור הקודם (לא את הלא-תקין).
  const buildSaveData = useCallback(() => {
    const f = form;
    const s = savedRef.current || {};
    const out = {
      account_name: errors.account_name ? s.account_name || "" : f.account_name,
      phone: errors.phone ? s.phone || "" : joinPhone(f.phonePrefix, f.phoneLocal),
      email: errors.email ? s.email || "" : f.email,
      address: errors.address ? s.address || "" : f.address,
      registration_number: errors.registration_number ? s.registration_number || "" : f.registration_number,
      registration_number_type: f.registration_number_type,
      customer_type: f.customer_type,
      account_category: f.account_category,
      industry: f.industry,
      website_domain: errors.website_domain ? s.website_domain || "" : f.website_domain,
      internal_notes: f.internal_notes,
    };
    return out;
  }, [form, errors]);

  const doSave = useCallback(async (saveData) => {
    setSaveState("saving");
    try {
      const res = await adminSaveRecord({ data: { entity: "Account", id: account.id, data: saveData } });
      if (!res.ok) {
        setSaveState("error");
        toast.error("שגיאה בשמירה", { description: Object.values(res.errors || {})[0] });
        return false;
      }
      // עדכן savedRef ו-form עם הערכים שנשמרו בפועל
      const rec = res.record;
      const { prefix, local } = splitPhone(rec.phone);
      const next = {
        account_name: rec.account_name || "",
        phone: rec.phone || "",
        phonePrefix: prefix,
        phoneLocal: local,
        email: rec.email || "",
        address: rec.address || "",
        registration_number: rec.registration_number || "",
        registration_number_type: rec.registration_number_type || "company_id",
        customer_type: rec.customer_type || "organization",
        account_category: rec.account_category || "",
        industry: rec.industry || [],
        website_domain: rec.website_domain || "",
        internal_notes: rec.internal_notes || "",
      };
      savedRef.current = { ...next };
      setForm((p) => ({ ...p, ...next }));
      setSaveState("saved");
      onSaved(rec);
      setTimeout(() => setSaveState("idle"), 1800);
      return true;
    } catch (e) {
      setSaveState("error");
      toast.error("שגיאה בשמירה", { description: actionErrorText(e) });
      return false;
    }
  }, [account, onSaved]);

  // אימות שדה בודד — מחזיר הודעת שגיאה או "".
  const validateField = useCallback((key, f) => {
    if (key === "email") return validateEmail(f.email);
    if (key === "phone") return validatePhone(f.phonePrefix, f.phoneLocal);
    if (key === "website_domain") return validateWebsite(f.website_domain);
    if (key === "account_name") return f.account_name.trim() ? "" : "שם הלקוח נדרש";
    return "";
  }, []);

  // בעת יציאה משדה: אימות, ואם תקין ושונה — שמירה מיידית.
  const handleBlur = useCallback(async (key) => {
    const f = form;
    const msg = validateField(key, f);
    setErrors((p) => ({ ...p, [key]: msg }));
    if (msg) return; // לא תקין — לא שומר

    const s = savedRef.current || {};
    let changed = false;
    if (key === "phone") {
      changed = joinPhone(f.phonePrefix, f.phoneLocal) !== (s.phone || "");
    } else if (TEXT_FIELDS.includes(key)) {
      changed = f[key] !== (s[key] || "");
    } else if (key === "registration_number_type" || key === "customer_type" || key === "account_category" || key === "industry") {
      changed = JSON.stringify(f[key]) !== JSON.stringify(s[key] || []);
    }
    if (!changed) return;

    await doSave(buildSaveData());
  }, [form, validateField, buildSaveData, doSave]);

  if (!form) return null;

  const customerTypes = optionsOf("customer_type");
  const regTypes = optionsOf("registration_number_type");
  const categories = optionsOf("account_category");
  const industries = optionsOf("industry");

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-[640px] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="flex items-center justify-between text-right text-xl">
            <span>עדכון פרטי לקוח</span>
            <SaveIndicator state={saveState} />
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <Field label="שם הארגון / הלקוח" required error={errors.account_name}>
            <Input
              value={form.account_name}
              onChange={(e) => set("account_name", e.target.value)}
              onBlur={() => handleBlur("account_name")}
              className={inputClass(errors.account_name)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="אימייל" error={errors.email}>
              <Input
                value={form.email}
                onChange={(e) => set("email", e.target.value.replace(/[\u0590-\u05FF]/g, ""))}
                onBlur={() => handleBlur("email")}
                dir="ltr"
                placeholder="name@example.com"
                className={inputClass(errors.email)}
              />
            </Field>
            <Field label="טלפון" error={errors.phone}>
              <div className="flex gap-2">
                <Input
                  value={form.phoneLocal}
                  onChange={(e) => set("phoneLocal", e.target.value.replace(/\D/g, ""))}
                  onBlur={() => handleBlur("phone")}
                  dir="ltr"
                  className={inputClass(errors.phone)}
                />
                <input
                  list="phone-prefixes"
                  value={form.phonePrefix}
                  onChange={(e) => set("phonePrefix", e.target.value)}
                  onBlur={() => handleBlur("phone")}
                  dir="ltr"
                  placeholder="+972"
                  className="h-9 w-24 shrink-0 rounded-md border border-input bg-background px-2 text-center text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <datalist id="phone-prefixes">
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code + c.label} value={c.code}>{c.label}</option>
                  ))}
                </datalist>
              </div>
            </Field>
          </div>

          <Field label="כתובת">
            <Input
              value={form.address}
              onChange={(e) => set("address", e.target.value)}
              onBlur={() => handleBlur("address")}
              className={inputClass(errors.address)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="מספר רישום (ח.פ / ת.ז)">
              <Input
                value={form.registration_number}
                onChange={(e) => set("registration_number", e.target.value.replace(/\D/g, ""))}
                onBlur={() => handleBlur("registration_number")}
                className={inputClass(errors.registration_number)}
              />
            </Field>
            <Field label="סוג מספר רישום">
              <Select
                value={form.registration_number_type}
                onChange={(v) => { set("registration_number_type", v); }}
                options={regTypes}
                onBlur={() => handleBlur("registration_number_type")}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="פרטי / חברה">
              <Select
                value={form.customer_type}
                onChange={(v) => set("customer_type", v)}
                options={customerTypes}
                onBlur={() => handleBlur("customer_type")}
              />
            </Field>
            <Field label="סוג ארגון">
              <Select
                value={form.account_category}
                onChange={(v) => set("account_category", v)}
                options={[{ value: "", label: "— ללא —" }, ...categories]}
                onBlur={() => handleBlur("account_category")}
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
                  onBlur={() => handleBlur("industry")}
                  className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-all ${
                    form.industry.includes(opt.value)
                      ? "border-[#00707a] bg-[#e3f1f2] text-[#00707a]"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="אתר אינטרנט" error={errors.website_domain}>
            <Input
              value={form.website_domain}
              onChange={(e) => set("website_domain", e.target.value.replace(/[\u0590-\u05FF]/g, ""))}
              onBlur={() => handleBlur("website_domain")}
              dir="ltr"
              placeholder="www.example.com"
              className={inputClass(errors.website_domain)}
            />
          </Field>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-ghost flex-1">סיום</button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function inputClass(err) {
  return err ? "border-[#c0392b] focus-visible:ring-[#c0392b]" : "";
}

function SaveIndicator({ state }) {
  if (state === "saving") return <span className="flex items-center gap-1.5 text-sm font-normal text-[#4d646b]"><Loader2 className="h-3.5 w-3.5 animate-spin" /> שומר…</span>;
  if (state === "saved") return <span className="flex items-center gap-1.5 text-sm font-normal text-[#10a56a]"><Check className="h-3.5 w-3.5" /> נשמר</span>;
  if (state === "error") return <span className="flex items-center gap-1.5 text-sm font-normal text-[#c0392b]"><AlertCircle className="h-3.5 w-3.5" /> שגיאה</span>;
  return null;
}

function Field({ label, required, error, children }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[13px] text-muted-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-[#c0392b]">{error}</p>}
    </div>
  );
}

function Select({ value, onChange, options, onBlur }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm font-medium"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export default AccountEditDialog;