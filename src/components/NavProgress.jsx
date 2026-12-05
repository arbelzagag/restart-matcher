import { useRouterState } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

// מחוון טעינה בזמן מעבר בין דפים — פס עליון וכיתוב קטן, כדי שהמערכת לא תיראה תקועה.
export default function NavProgress() {
  const loading = useRouterState({ select: (s) => s.isLoading || s.status === "pending" });
  if (!loading) return null;
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden bg-primary/15">
        <div className="h-full w-1/3 animate-pulse bg-primary" />
      </div>
      <div role="status" className="fixed left-4 top-3 z-[100] flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold text-primary shadow-md">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> טוען…
      </div>
    </>
  );
}