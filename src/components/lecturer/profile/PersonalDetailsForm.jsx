import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { SectionCard, SaveBar } from "@/components/lecturer/profile/ProfileSection";
import { TextField } from "@/components/lecturer/profile/ProfileFields";
import { digitsOnly, asciiOnly } from "@/lib/input-sanitize";

// פרטים אישיים — שם ודרכי קשר. אותם פרטים מופיעים אצל ניר ובכל המערכת.
export function PersonalDetailsForm({ profile, saving, onSave }) {
  const [form, setForm] = useState({
    name: profile.name || "",
    phone: profile.phone || "",
    email: profile.email || "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({ name: profile.name || "", phone: profile.phone || "", email: profile.email || "" });
  }, [profile.name, profile.phone, profile.email]);

  const set = (key, sanitize) => (event) => {
    const value = sanitize ? sanitize(event.target.value) : event.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setError("");
    setFieldErrors((prev) => ({ ...prev, [key === "name" ? "full_name" : key]: undefined }));
  };

  const submit = async () => {
    if (saving) return;
    if (!form.name.trim()) return setError("נשמח שנמלא את השם");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError("כתובת האימייל לא נראית תקינה");
    setError("");
    try {
      await onSave({ name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() });
      setSaved(true);
      setFieldErrors({});
    } catch (err) {
      setFieldErrors(err?.fieldErrors || {});
      if (err?.fieldErrors?._form) setError(err.fieldErrors._form);
    }
  };

  return (
    <SectionCard title="פרטים אישיים" description="השם ודרכי הקשר שבהן ניר יוצר איתך קשר לפני הרצאה">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="שם מלא" value={form.name} onChange={set("name")} error={fieldErrors.full_name} />
        <TextField
          label="טלפון"
          error={fieldErrors.phone}
          type="tel"
          inputDir="ltr"
          value={form.phone}
          onChange={set("phone", digitsOnly)}
          placeholder="0500000000"
        />
        <TextField
          label="אימייל"
          error={fieldErrors.email}
          hint="לכאן יגיעו פניות והזמנות להרצאות"
          className="sm:col-span-2"
          type="email"
          inputDir="ltr"
          value={form.email}
          onChange={set("email", asciiOnly)}
        />
      </div>

      {error && (
        <p className="mt-4 flex items-center gap-1.5 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      )}

      <SaveBar onSave={submit} saving={saving} saved={saved} />
    </SectionCard>
  );
}

export default PersonalDetailsForm;