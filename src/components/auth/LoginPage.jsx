import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { loginWithMfa } from "@/lib/authMfa";
import { safeReturnTo } from "@/lib/authReturnTo";

// The /login page. ?returnTo= (or the platform's ?from_url=) is where the visitor
// goes after signing in — the login gate and the MCP consent page send people here with it.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await loginWithMfa(email, password);
      if (result.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      // A hard redirect: the app re-initializes with the new session.
      window.location.href = returnTo;
    } catch (err) {
      setError("האימייל או הסיסמה שגויים, אם עדיין לא נרשמת, ניתן להירשם עם כתובת האימייל שלך");
      setBusy(false);
    }
  }

  // The second sign-in step (authenticator app or text message) replaces the whole page.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  return (
    <AuthLayout photo title="כניסה לאזור האישי" subtitle="ברוכים השבים למרכז המרצים">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="login-email" className="text-[14px] font-semibold">אימייל</Label>
          <Input id="login-email" type="email" dir="ltr" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-xl bg-card text-right text-[15px]" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="login-password" className="text-[14px] font-semibold">סיסמה</Label>
          <div className="relative">
            <Input id="login-password" type={showPassword ? "text" : "password"} dir="ltr" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-xl bg-card pl-11 text-right text-[15px]" required />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "הסתרת הסיסמה" : "הצגת הסיסמה"} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-primary">
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          </div>
          <div className="flex justify-start">
            <AuthLink to="/forgot-password" returnTo={returnTo} className="text-[13px] text-muted-foreground underline underline-offset-4 transition-colors hover:text-primary">
              שכחתי סיסמה
            </AuthLink>
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="מתחבר..." className="h-12 w-full rounded-xl text-[16px] font-semibold">
          כניסה
        </SubmitButton>
      </form>
      <SocialButtons after returnTo={returnTo} onError={setError} />
      <p className="mt-7 text-center text-[14px] text-muted-foreground">
        כניסה ראשונה?{" "}
        <AuthLink to="/register" returnTo={returnTo} className="font-semibold text-primary underline underline-offset-4">
          הרשמה
        </AuthLink>
      </p>
    </AuthLayout>
  );
}