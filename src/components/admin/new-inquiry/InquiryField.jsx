import { Label } from "@/components/ui/label";

// שדה בטופס, עם סימון חובה / חסר לשלב, ושגיאת שמירה ליד השדה.
export default function InquiryField({ label, required, missing, error, className = "", children }) {
  return (
    <div className={`space-y-1 ${className}`}>
      <Label className="flex items-center gap-1 text-[13px] text-muted-foreground">
        {label}
        {required && <span className="text-destructive">*</span>}
        {!required && missing && <span className="text-[11.5px] font-semibold text-amber-700">· חסר לשלב</span>}
      </Label>
      {children}
      {error && <p className="text-[12.5px] font-medium text-destructive">{error}</p>}
    </div>
  );
}