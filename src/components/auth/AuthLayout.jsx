import { RestartLogo } from "@/components/RestartLogo";

export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-foreground" dir="rtl">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4 text-center">
          <RestartLogo />
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary">
            <Icon className="h-7 w-7 text-primary-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-[28px] font-bold text-foreground">{title}</h1>
          {subtitle && <p className="text-[16px] text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="rounded-2xl border border-border bg-card p-8 text-card-foreground">{children}</div>
        {footer && <p className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</p>}
      </div>
    </div>
  );
}

export default AuthLayout;