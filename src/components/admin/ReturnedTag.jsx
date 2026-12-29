import { RotateCcw } from "lucide-react";
import { formatDateLong } from "@/lib/lecturer-format";

// ״הוחזרה״ — הפנייה נסגרה פעם וחזרה לטיפול (returned.server.js). מידע שקט, לא התראה. at — מתי הוחזרה.
export default function ReturnedTag({ at }) {
  if (!at) return null;
  const day = String(at).slice(0, 10);
  return (
    <span title={`הפנייה נסגרה, והוחזרה לטיפול ב-${day.split("-").reverse().join("/")}`} className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium leading-none text-muted-foreground">
      <RotateCcw className="h-3 w-3" aria-hidden="true" />
      הוחזרה<span className="sr-only"> לטיפול ב-{formatDateLong(day)}</span>
    </span>
  );
}
