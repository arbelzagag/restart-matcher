import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

// תגית ״מועד פתוח״ — בקשה שנשלחה בלי תאריך ושעה. אותה שפה אצל ניר ואצל המרצה:
// סגול (לא בשימוש בצבעי הלוח), מסגרת מקווקוות, אייקון שעון והמילים — לא מסתמכים על צבע בלבד.
export const OPEN_DATE_LABEL = "מועד פתוח";

export default function OpenDateBadge({ children = OPEN_DATE_LABEL, size = "sm", className }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[#9d92e6] bg-[#efedfc] font-semibold text-[#4b3db0]",
        size === "md" ? "px-2.5 py-0.5 text-[13px]" : "px-2 py-px text-[11.5px]",
        className
      )}
    >
      <Clock className={size === "md" ? "h-3.5 w-3.5" : "h-3 w-3"} strokeWidth={2.2} aria-hidden="true" />
      {children}
    </span>
  );
}
