import { useEffect, useState } from "react";
import { AlertCircle, Lock } from "lucide-react";
import { SectionCard, SaveBar } from "@/components/lecturer/profile/ProfileSection";
import { TextField } from "@/components/lecturer/profile/ProfileFields";
import { digitsOnly } from "@/lib/input-sanitize";

// פרטים אישיים — שם וטלפון לעריכה. המייל משמש לשיוך החשבון ולכן מוצג לקריאה בלבד.
export function PersonalDetailsForm({ profile, saving, onSave }) {
  const [form, setForm] = useState({ name: profile.name || "", phone: profile.phone || "" });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({ name: profile.name || "", phone: profile.phone || "" });
  }, [profile.name, profile.phone]);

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
    if (!/^[\u05D0-\u05EA\s'"\-״׳]+$/.test(form.name.trim())) return setFieldErrors({ full_name: "יש לכתוב את השם בעברית בלבד" });
    setError("");
    try {
      await onSave({ name: form.name.trim(), phone: form.phone.trim() });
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
        <div className="sm:col-span-2">
          <div className="flex items-center gap-1 text-sm font-medium text-foreground">
            <Lock className="h-3.5 w-3.5 text-muted-foreground" /> אימייל
          </div>
          <div dir="ltr" className="mt-1.5 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-right text-[15px] text-muted-foreground">
            {profile.email || "—"}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">המייל מקשר את החשבון שלך לכרטיס המרצה, לשינוי יש לפנות לניר</p>
        </div>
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