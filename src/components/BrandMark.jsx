import { LOGO_URL } from "@/components/RestartLogo";
import { cn } from "@/lib/utils";

// מיתוג המוצר בסרגל הניווט: הלוגו המקורי של RESTART, שם המוצר RESTORY והכיתוב ״מרכז המרצים״.
// tone="dark" — על הרקע הכהה של אזור המיתוג.
export default function BrandMark({ tone = "light" }) {
  const dark = tone === "dark";
  return (
    <div className="flex items-center gap-2.5">
      <img src={LOGO_URL} alt="RESTART" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full" />
      <div className="flex flex-col leading-none">
        <span className={cn("text-base font-bold tracking-[0.1em]", dark ? "text-brand-navy-foreground" : "text-foreground")}>RESTORY</span>
        <span className={cn("mt-1 text-[12.5px]", dark ? "text-brand-navy-foreground/70" : "text-muted-foreground")}>מרכז המרצים</span>
      </div>
    </div>
  );
}