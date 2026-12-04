import { Lock, Mail, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { MfaFlow } from "@/components/auth/MfaFlow";
import { MfaScreen } from "@/components/auth/MfaParts";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";
import { saveAppUserToken } from "@/lib/app-session";

const isAlreadyVerified = (err) => err?.status === 400 && /already verified/i.test(err?.message ?? "");
const isAlreadyRegistered = (err) => err?.status === 400 && /already (registered|exists)|exists|registered/i.test(err?.message ?? "");

// הודעת שגיאה תואמת לכישלון הרשמה — לפי השגיאה בפועל, ללא הנחיית הזמנה.
function registerErrorText(err) {
  if (isAlreadyRegistered(err)) return "כתובת האימייל כבר רשומה. ניתן להתחבר או לאפס סיסמה.";
  return "ההרשמה נכשלה. נסה שוב בעוד רגע.";
}

/**
 * The /register page: register → OTP → verifyOtp → setToken. Registration alone
 * does not sign the user in (the account is unverified), so the code step is never
 * skipped and loginViaEmailPassword is never called right after register.
 */
export function RegisterPage() {
  const returnTo = safeReturnTo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mfaChallenge, setMfaChallenge] = useState(null);
  const [pwError, setPwError] = useState("");
  const [confirmError, setConfirmError] = useState("");

  async function register(e) {
    e.preventDefault();
    setError("");
    setPwError("");
    setConfirmError("");
    if (password.length < 8) {
      setPwError("יש להזין סיסמה באורך 8 תווים לפחות");
      return;
    }
    if (password !== confirm) {
      setConfirmError("הסיסמאות אינן תואמות");
      return;
    }
    setBusy(true);
    try {
      await base44.auth.register({ email, password });
      setStep("otp");
    } catch (err) {
      setError(registerErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await base44.auth.verifyOtp({ email, otpCode });
      if (result?.mfa_required) {
        setMfaChallenge(result);
        return;
      }
      if (result?.access_token) { base44.auth.setToken(result.access_token); saveAppUserToken(result.access_token); }
      window.location.href = returnTo;
    } catch (err) {
      // Verified server-side but the answer never arrived: the code is spent and
      // there is no token, so the only way forward is a normal sign-in.
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError("קוד האימות שגוי או שפג תוקפו");
      setBusy(false);
    }
  }

  async function resend() {
    setError("");
    try {
      await base44.auth.resendOtp(email);
      toast("הקוד נשלח", { description: "בדקו את תיבת המייל לקוד החדש." });
    } catch (err) {
      if (isAlreadyVerified(err)) setStep("already_verified");
      else setError("שליחת הקוד נכשלה");
    }
  }

  // The account is verified; the second sign-in step replaces the whole page and finishes signing in.
  if (mfaChallenge) return <MfaScreen><MfaFlow challenge={mfaChallenge} returnTo={returnTo} /></MfaScreen>;

  if (step === "already_verified") {
    return (
      <AuthLayout icon={UserPlus} title="הרשמה למרכז המרצים" subtitle="השלמת ההרשמה ל-RESTART">
        <p className="mb-4 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{email}</span> כבר אומת. יש להתחבר כדי להמשיך.
        </p>
        <AuthLink to="/login" returnTo={returnTo} className="inline-flex h-12 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90">
          כניסה
        </AuthLink>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout icon={Mail} title="אימות כתובת המייל" subtitle="שלב אחרון בהרשמה ל-RESTART">
        <form onSubmit={verify}>
          <p className="mb-4 text-sm text-muted-foreground">
            שלחנו קוד בן 6 ספרות אל <span className="font-medium text-foreground">{email}</span>.
          </p>
          <AuthError>{error}</AuthError>
          <div className="mb-6 flex justify-center">
            <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <InputOTPSlot key={i} index={i} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <SubmitButton busy={busy} busyLabel="מאמת..." disabled={busy || otpCode.length < 6}>
            אימות
          </SubmitButton>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            לא קיבלת את הקוד?{" "}
            <button type="button" onClick={resend} className="font-medium text-primary hover:underline">
              שליחה מחדש
            </button>
          </p>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={UserPlus} title="הרשמה למרכז המרצים" subtitle="השלמת ההרשמה ל-RESTART">
      <p className="mb-4 rounded-md bg-accent px-4 py-3 text-sm text-accent-foreground">
        כדי להתחבר לכרטיס המרצה שלך, יש להירשם עם כתובת המייל שמסרת לניר.
      </p>
      <AuthError>{error}</AuthError>
      <form onSubmit={register} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-email">אימייל</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 pl-10" disabled={busy} required />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-password">בחירת סיסמה</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-password" type="password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => { setPassword(e.target.value); setPwError(""); }} className="h-12 pl-10" disabled={busy} required />
          </div>
          <p className="text-xs text-muted-foreground">לפחות 8 תווים</p>
          {pwError && <p className="text-sm text-destructive">{pwError}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="register-confirm">אימות סיסמה</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="register-confirm" type="password" autoComplete="new-password" placeholder="••••••••" value={confirm} onChange={(e) => { setConfirm(e.target.value); setConfirmError(""); }} className="h-12 pl-10" disabled={busy} required />
          </div>
          {confirmError && <p className="text-sm text-destructive">{confirmError}</p>}
        </div>
        <SubmitButton busy={busy} busyLabel="נרשם...">
          המשך לאימות אימייל
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        כבר נרשמת?{" "}
        <AuthLink to="/login" returnTo={returnTo}>
          כניסה
        </AuthLink>
      </p>
    </AuthLayout>
  );
}