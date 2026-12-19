import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { acceptLegalDocument } from "@/lib/lecturer-onboarding-fns";

// שלב אישור מדיניות פרטיות. step.document מגיע מהשרת (הגרסה הנוכחית ב-LegalDocument) — אין קישור קבוע בקוד.
export default function PrivacyPolicyStep({ step, onDone }) {
  const accept = useServerFn(acceptLegalDocument);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const doc = step.document;

  const submit = async () => {
    if (!checked || saving) return;
    setSaving(true);
    setError("");
    const res = await accept({ data: { document_id: doc.id } }).catch(() => ({ ok: false }));
    setSaving(false);
    if (!res?.ok) return setError(Object.values(res?.errors || {})[0] || "האישור לא נשמר, נא לנסות שוב");
    onDone();
  };

  return (
    <div>
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <ShieldCheck className="h-8 w-8" />
      </span>
      <h1 className="mt-6 text-2xl font-bold text-foreground">{doc.title || "מדיניות הפרטיות"}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        כדי להמשיך לאזור המרצה יש לעיין במדיניות הפרטיות של RESTART ולאשר אותה
        {doc.version_label ? ` (גרסה: ${doc.version_label})` : ""}
      </p>

      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-6 w-full">
        <ExternalLink className="h-4 w-4" /> לעיון במדיניות הפרטיות
      </a>

      <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card px-4 py-3 text-right">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]"
        />
        <span className="text-[15px] font-medium text-foreground">קראתי ואני מאשר את מדיניות הפרטיות</span>
      </label>

      {error && <p role="alert" className="mt-3 text-[13px] font-medium text-destructive">{error}</p>}

      <button type="button" onClick={submit} disabled={!checked || saving} className="btn-primary mt-6 w-full">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />} המשך
      </button>
    </div>
  );
}
