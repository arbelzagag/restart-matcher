import { cn } from "@/lib/utils";

// פריט בסיכום ההרצאה שהתקיימה: אייקון, תווית וערך. wide — לרוחב כל השורה.
export default function SummaryItem({ icon: Icon, label, wide, children }) {
  return (
    <div className={cn("flex min-w-0 items-start gap-2.5", wide && "sm:col-span-2 xl:col-span-3")}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-board-ops/80" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-[12px] text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-[14.5px] font-semibold leading-snug text-foreground">{children}</dd>
      </div>
    </div>
  );
}