import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock, Info, Loader2, Plus, X } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { adminDecideLecturerRequest, adminLoadLecturerRequest } from "@/lib/lecturer-request-fns";
import { notifyLecturerRequestsChanged } from "@/lib/lecturer-requests-pending";

// רשימה אחת של תגיות: נוסף (+, ירוק), הוסר (X, אדום), ללא שינוי (אפור). המקרא ב-tooltip ליד הכותרת.
const KIND = {
  added: { Icon: Plus, cls: "border-green-300 bg-green-50 text-green-800", label: "נוסף" },
  removed: { Icon: X, cls: "border-red-200 bg-red-50 text-red-700", label: "הוסר" },
  same: { Icon: null, cls: "border-border bg-card text-muted-foreground", label: "ללא שינוי" },
};

function diffValues(current, proposed) {
  return [
    ...proposed.filter((n) => !current.includes(n)).map((name) => ({ name, kind: "added" })),
    ...current.filter((n) => !proposed.includes(n)).map((name) => ({ name, kind: "removed" })),
    ...current.filter((n) => proposed.includes(n)).map((name) => ({ name, kind: "same" })),
  ];
}

// הצעת שינוי ערכים שהמרצה שלח — מוצגת בעמוד המרצה עם אישור/דחייה. onApproved מקבל את שמות הערכים החדשים.
export default function LecturerValuesRequest({ lecturerId, onApproved }) {
  const load = useServerFn(adminLoadLecturerRequest);
  const decide = useServerFn(adminDecideLecturerRequest);
  const [request, setRequest] = useState(null);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    let alive = true;
    load({ data: { lecturer_id: lecturerId } }).then((r) => alive && setRequest(r)).catch(() => {});
    return () => { alive = false; };
  }, [lecturerId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!request) return null;

  const onDecide = async (decision) => {
    setBusy(decision);
    const res = await decide({ data: { request_id: request.id, decision } }).catch(() => ({ ok: false }));
    setBusy("");
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "הפעולה נכשלה, נסו שוב");
    if (decision === "approved") onApproved?.(request.proposed);
    toast.success(decision === "approved" ? "הערכים עודכנו לפי ההצעה" : "ההצעה נדחתה");
    setRequest(null);
    notifyLecturerRequestsChanged();
  };

  return (
    <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
      <div className="flex items-center gap-2 text-[14px] font-semibold text-amber-900">
        <Clock className="h-4 w-4 text-amber-600" /> המרצה הציע שינוי בערכים
        <TooltipProvider delayDuration={200}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="הסבר הסימנים" className="flex h-6 w-6 items-center justify-center rounded-full text-amber-700 hover:bg-amber-100">
                <Info className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" dir="rtl" className="max-w-[280px] text-right text-[12.5px] leading-relaxed">
              <span className="flex items-center gap-1"><Plus className="h-3.5 w-3.5 text-green-700" /> ירוק: ערך שהמרצה הוסיף</span>
              <span className="flex items-center gap-1"><X className="h-3.5 w-3.5 text-red-600" /> אדום: ערך שהמרצה ביקש להסיר</span>
              <span className="block">אפור, בלי סימן: ערך שנשאר ללא שינוי</span>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {diffValues(request.current, request.proposed).map(({ name, kind }) => {
          const { Icon, cls, label } = KIND[kind];
          return (
            <span key={name} title={label} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[13px] font-medium ${cls}`}>
              {name}
              {Icon && <Icon aria-label={label} className="h-3.5 w-3.5 shrink-0" />}
            </span>
          );
        })}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => onDecide("approved")} disabled={!!busy} className="btn-primary">
          {busy === "approved" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} אישור
        </button>
        <button type="button" onClick={() => onDecide("rejected")} disabled={!!busy} className="btn-ghost">
          {busy === "rejected" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} דחייה
        </button>
      </div>
    </div>
  );
}
