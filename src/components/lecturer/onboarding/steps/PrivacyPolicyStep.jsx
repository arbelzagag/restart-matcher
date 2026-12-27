import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { acceptLegalDocument } from "@/lib/lecturer-onboarding-fns";
import OnboardingActions from "@/components/lecturer/onboarding/OnboardingActions";

// נוסח לפי מצב המרצה: מרצה חדש מול מרצה שכבר אישר גרסה קודמת (step.returning).
const TEXT = {
  first: {
    title: "מדיניות הפרטיות",
    body: "כדי להמשיך לאזור המרצה יש לעיין במדיניות הפרטיות של RESTART ולאשר אותה",
    agree: "קראתי ואני מאשר את",
  },
  update: {
    title: "עדכנו את מדיניות הפרטיות",
    body: "מדיניות הפרטיות של RESTART עודכנה. כדי להמשיך לאזור המרצה יש לעיין בגרסה המעודכנת ולאשר אותה",
    agree: "קראתי ואני מאשר את",
  },
};

// שלב אישור מדיניות פרטיות. step.document מגיע מהשרת (הגרסה הנוכחית ב-LegalDocument) — אין קישור קבוע בקוד.
export default function PrivacyPolicyStep({ step, onDone }) {
  const accept = useServerFn(acceptLegalDocument);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const doc = step.document;
  const t = step.returning ? TEXT.update : TEXT.first;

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
      <h1 className="mt-6 text-2xl font-bold text-foreground">{t.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{t.body}</p>

      <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card px-4 py-3 text-right">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]"
        />
        <span className="text-[15px] font-medium text-foreground">
          {t.agree}{" "}
          {/* קישור בתוך התווית: לחיצה עליו פותחת את המסמך בלשונית חדשה ולא מסמנת את התיבה. */}
          <a
            href={doc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
          >
            מדיניות הפרטיות
            <ExternalLink className="h-3.5 w-3.5" aria-label="נפתח בלשונית חדשה" />
          </a>
        </span>
      </label>

      {error && <p role="alert" className="mt-3 text-[13px] font-medium text-destructive">{error}</p>}

      <OnboardingActions>
        <button type="button" onClick={submit} disabled={!checked || saving} className="btn-primary">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} המשך
        </button>
      </OnboardingActions>
    </div>
  );
}
