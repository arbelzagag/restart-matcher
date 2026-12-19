import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, Clock, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { adminDecideLecturerRequest, adminLoadLecturerRequest } from "@/lib/lecturer-request-fns";
import { notifyLecturerRequestsChanged } from "@/lib/lecturer-requests-pending";

const Tags = ({ names, tone }) =>
  names.length ? (
    names.map((n) => (
      <span key={n} className={`rounded-md border px-2 py-0.5 text-[13px] font-medium ${tone}`}>{n}</span>
    ))
  ) : (
    <span className="text-[13px] text-muted-foreground">ללא ערכים</span>
  );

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
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-muted-foreground">נוכחי:</span>
        <Tags names={request.current} tone="border-border bg-card text-muted-foreground" />
        <ArrowLeft className="mx-1 h-4 w-4 text-amber-600" />
        <span className="text-[12px] text-muted-foreground">מוצע:</span>
        <Tags names={request.proposed} tone="border-amber-300 bg-white text-amber-900" />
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
