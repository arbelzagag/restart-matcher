import { Hourglass, LogOut, RefreshCw } from "lucide-react";
import { useSecureLogout } from "@/lib/use-secure-logout";

// מוצג למשתמש מחובר שעדיין לא שויך לרשומת מרצה — בלי גישה לנתונים.
export default function PendingLinkScreen({ email }) {
  const logout = useSecureLogout();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5" dir="rtl">
      <div className="surface-card w-full max-w-[460px] px-8 py-12 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <Hourglass className="h-8 w-8" />
        </span>
        <h1 className="mt-6 text-2xl font-bold text-foreground">החשבון ממתין לשיוך</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          החשבון שלך נוצר בהצלחה, אך עדיין לא קושר לכרטיס מרצה במערכת.
          כדי להשלים את ההצטרפות יש לפנות לניר ולבקש שיוודא שכתובת המייל בכרטיס המרצה שלך היא:
        </p>
        {email && <p className="mt-3 font-semibold text-foreground" dir="ltr">{email}</p>}
        <div className="mt-8 flex flex-col gap-3">
          <button onClick={() => window.location.reload()} className="btn-primary w-full">
            <RefreshCw className="h-4 w-4" />
            בדיקה מחדש
          </button>
          <button onClick={() => logout("/login")} className="btn-ghost w-full">
            <LogOut className="h-4 w-4" />
            התנתקות
          </button>
        </div>
      </div>
    </div>
  );
}