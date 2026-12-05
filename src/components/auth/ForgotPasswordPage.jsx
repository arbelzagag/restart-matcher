import { ArrowRight, MailCheck } from "lucide-react";
import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";

// The /forgot-password page. Always ends in the generic "if an account exists"
// message: the API does not reveal whether the email is registered, and neither should the UI.
export function ForgotPasswordPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await base44.auth.resetPasswordRequest(email);
    } catch {
      // Same outcome either way.
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  return (
    <AuthLayout photo eyebrow="קורה לכולם" title="שכחת סיסמה?" subtitle="אין לחץ, נשלח לך קישור ליצירת סיסמה חדשה" caption="גם התחלה חדשה מתחילה בצעד קטן">
      {sent ? (
        <div className="flex items-start gap-3 rounded-xl bg-accent px-4 py-4 text-[14px] leading-relaxed text-accent-foreground">
          <MailCheck className="mt-0.5 h-5 w-5 flex-none" aria-hidden="true" />
          <p>אם קיים חשבון עם כתובת המייל הזו, קישור לאיפוס הסיסמה יגיע אליך בדקות הקרובות</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="forgot-email" className="text-[14px] font-semibold">אימייל</Label>
            <Input id="forgot-email" type="email" dir="ltr" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl bg-card text-right text-[15px]" required />
          </div>
          <SubmitButton busy={busy} busyLabel="שולח...">
            שליחת קישור לאיפוס
          </SubmitButton>
        </form>
      )}
      <p className="mt-7 text-center text-[14px]">
        <AuthLink to="/login" returnTo={returnTo} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          חזרה לכניסה
        </AuthLink>
      </p>
    </AuthLayout>
  );
}