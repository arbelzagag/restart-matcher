import { RestartLogo } from "@/components/RestartLogo";
import AuthPhoto from "@/components/auth/AuthPhoto";

// photo: מסך מפוצל עם תמונת הרצאה — לצד הטופס במחשב, מעליו במובייל.
export function AuthLayout({ icon: Icon, title, subtitle, footer, photo = false, children }) {
  if (photo) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10 lg:p-6" dir="rtl">
        <div className="flex flex-1 items-center justify-center px-6 pb-10 pt-8 lg:px-10 lg:py-10">
          <div className="auth-rise w-full max-w-[400px]">
            <RestartLogo />
            <h1 className="mt-8 text-[30px] font-bold leading-tight tracking-[-0.01em] text-foreground lg:text-[34px]">{title}</h1>
            {subtitle && <p className="mt-2 text-[16px] text-muted-foreground">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <p className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</p>}
          </div>
        </div>
        <AuthPhoto />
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