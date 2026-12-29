import { Loader2, Check, AlertCircle } from "lucide-react";

export const inputCls =
  "w-full rounded-[8px] border border-border bg-background px-3 py-2 text-[15px] text-foreground outline-none transition-colors focus:border-primary aria-[invalid=true]:border-destructive";

export function EditSection({ title, children }) {
  return (
    <div className="lp-card rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
      <h2 className="mb-5 text-lg font-bold text-foreground">{title}</h2>
      <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}

// שדה עם תווית והודעת שגיאה מהשרת מתחתיו.
// action: כפתור קטן ליד התווית (עריכת שדה שאדמין הוסיף).
export function EditField({ label, error, children, full, action }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <div className="mb-1 flex items-center gap-1.5">
        <label className="block text-[13px] font-medium text-muted-foreground">{label}</label>
        {action}
      </div>
      {children}
      {error && <p role="alert" className="mt-1 text-[12px] font-medium text-destructive">{error}</p>}
    </div>
  );
}

export function SaveStatus({ status }) {
  if (status === "saving")
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> שומר…
      </span>
    );
  if (status === "saved")
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary">
        <Check className="h-3.5 w-3.5" /> נשמר
      </span>
    );
  if (status === "error")
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-destructive">
        <AlertCircle className="h-3.5 w-3.5" /> לא נשמר — יש שדות לתיקון
      </span>
    );
  return <span className="text-[13px] text-muted-foreground">השינויים נשמרים אוטומטית</span>;
}

export default EditSection;