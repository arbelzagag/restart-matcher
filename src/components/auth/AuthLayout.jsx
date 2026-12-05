import { Sparkles } from "lucide-react";
import { RestartLogo } from "@/components/RestartLogo";
import AuthPhoto from "@/components/auth/AuthPhoto";

// photo: מסך מפוצל עם תמונת הרצאה — לצד הטופס במחשב, מעליו במובייל.
// eyebrow: שורת פתיחה חמה מעל הכותרת. caption: המשפט על התמונה.
export function AuthLayout({ icon: Icon, title, subtitle, footer, photo = false, eyebrow, caption, children }) {
  if (photo) {
    return (
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10 lg:p-6" dir="rtl">
        <span className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-warm/20 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-1 items-center justify-center px-6 pb-10 pt-8 lg:px-10 lg:py-6">
          <div className="auth-rise relative w-full max-w-[400px]">
            <RestartLogo />
            {eyebrow && (
              <span className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-warm-soft px-3 py-1 text-[13px] font-semibold text-warm-foreground">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {eyebrow}
              </span>
            )}
            <h1 className={`${eyebrow ? "mt-3" : "mt-8"} text-[30px] font-bold leading-tight tracking-[-0.01em] text-foreground lg:text-[34px]`}>{title}</h1>
            <svg viewBox="0 0 120 10" className="mt-1 h-2.5 w-28 text-warm" aria-hidden="true">
              <path d="M2 6 Q 17 1 32 6 T 62 6 T 92 6 T 118 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="auth-squiggle" />
            </svg>
            {subtitle && <p className="mt-3 text-[16px] leading-relaxed text-muted-foreground">{subtitle}</p>}
            <div className="mt-7">{children}</div>
            {footer && <p className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</p>}
          </div>
        </div>
        <AuthPhoto caption={caption} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground" dir="rtl">
      <div className="auth-rise w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center gap-5 text-center">
          <RestartLogo />
          {Icon && (
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent">
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
          )}
          <div>
            <h1 className="text-[28px] font-bold leading-tight text-foreground">{title}</h1>
            {subtitle && <p className="mt-2 text-[16px] text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        <div className="rounded-[22px] border border-border bg-card p-7 text-card-foreground shadow-[0_24px_60px_-36px_rgba(18,54,59,0.35)] sm:p-8">{children}</div>
        {footer && <p className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</p>}
      </div>
    </div>
  );
}

export default AuthLayout;