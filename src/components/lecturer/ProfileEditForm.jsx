import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { TOPIC_THEMES } from "@/lib/sample-data";

const FIELD =
  "h-12 w-full rounded-xl border-[1.5px] border-input bg-card px-3 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";

// עריכת פרטי הפרופיל של המרצה — שם, טלפון, אימייל ותחומי הרצאה.
export function ProfileEditForm({ profile, onSave, onCancel }) {
  const [name, setName] = useState(profile.name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [email, setEmail] = useState(profile.email || "");
  const [topics, setTopics] = useState(profile.topics || []);
  const [error, setError] = useState("");

  const allTopics = [...new Set([...TOPIC_THEMES, ...topics])];

  const toggleTopic = (t) =>
    setTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  const submit = () => {
    if (!name.trim()) return setError("נשמח שנמלא את השם");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("כתובת האימייל לא נראית תקינה");
    setError("");
    onSave({ name: name.trim(), phone: phone.trim(), email: email.trim(), topics });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h2 className="text-base font-semibold text-foreground">עריכת הפרטים שלי</h2>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm text-muted-foreground">שם מלא</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm text-muted-foreground">טלפון</span>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={FIELD} placeholder="050-0000000" />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-2 block text-sm text-muted-foreground">אימייל</span>
          <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={`${FIELD} text-start`} />
        </label>
      </div>

      <div className="mt-5">
        <span className="block text-sm text-muted-foreground">תחומי הרצאה</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {allTopics.map((t) => {
            const on = topics.includes(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => toggleTopic(t)}
                aria-pressed={on}
                className={`rounded-full px-3.5 py-2 text-sm transition ${
                  on ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-secondary/70"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="mt-4 flex items-center gap-1.5 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <button
          onClick={submit}
          className="h-12 rounded-xl bg-primary px-7 text-base font-medium text-primary-foreground transition hover:bg-primary/90 active:scale-[0.98]"
        >
          שמור שינויים
        </button>
        <button onClick={onCancel} className="h-12 rounded-xl px-4 text-base text-muted-foreground transition hover:text-foreground">
          ביטול
        </button>
      </div>
    </div>
  );
}

export default ProfileEditForm;