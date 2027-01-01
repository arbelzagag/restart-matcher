import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminClearFollowup } from "@/lib/activity-fns";
import { fmtNaive } from "@/lib/customer-activity";
import { actionErrorText } from "@/lib/action-error";

// סיום המעקב הפעיל של הפנייה — משותף לשורת המעקב ולרשימת "דורש תשומת לב" בכותרת.
export function useClearFollowup(opportunityId) {
  const [busy, setBusy] = useState(false);
  const clear = useServerFn(adminClearFollowup);
  const qc = useQueryClient();
  const done = async () => {
    if (!opportunityId) return;
    setBusy(true);
    try {
      const res = await clear({ data: { id: opportunityId } });
      if (!res.ok) return toast.error("סימון המעקב כבוצע נכשל", { description: Object.values(res.errors || {})[0] });
      await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
    } catch (error) {
      toast.error("סיום המעקב נכשל", { description: actionErrorText(error) });
    } finally {
      setBusy(false);
    }
  };
  return { done, busy };
}

// המעקב הפעיל של הפנייה — פעמון עדין, ואפשרות לסמן שהמעקב הסתיים.
export default function FollowupRow({ opportunityId, followup }) {
  const { done, busy } = useClearFollowup(opportunityId);
  if (!followup) return null;

  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-primary/20 bg-accent/40 px-3 py-2">
      <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold text-primary">
          מעקב · <span dir="ltr" className="tabular-nums">{fmtNaive(followup.at)}</span>
        </p>
        {followup.action && <p className="text-[13px] leading-snug text-foreground">{followup.action}</p>}
      </div>
      <button type="button" disabled={busy} onClick={done} className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-primary hover:opacity-75 disabled:opacity-50">
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" aria-hidden="true" />} בוצע
      </button>
    </div>
  );
}