import { Skeleton } from "@/components/ui/skeleton";

// טעינה של לוח חודשי — אותה רשת, בלי תוכן.
export function CalendarSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">טוען…</span>
      <Skeleton className="mb-5 h-6 w-40" />
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 35 }, (_, i) => <Skeleton key={i} className="h-16 md:h-20" />)}
      </div>
    </div>
  );
}
