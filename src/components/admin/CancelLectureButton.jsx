import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Ban, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { adminCancelLecture } from "@/lib/inquiry-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";
import CancelReasonSelect from "@/components/admin/CancelReasonSelect";

// ביטול הרצאה בכל שלב — עם אישור. המרצים שהוזמנו מקבלים עדכון באפליקציה.
export default function CancelLectureButton({ opportunityId, invitedCount = 0, className = "" }) {
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const navigate = useNavigate();
  const { reload } = useOpportunityStore();

  const cancel = async () => {
    setBusy(true);
    try {
      if (!reason) return;
      const res = await adminCancelLecture({ data: { id: opportunityId, loss_reason: reason } });
      if (res?.ok === false) return toast.error("הביטול נכשל", { description: Object.values(res.errors || {})[0] });
      toast.success("ההרצאה בוטלה", { description: invitedCount ? "המרצים שהוזמנו קיבלו עדכון באפליקציה" : undefined });
      await reload();
      navigate({ to: "/" });
    } catch (e) {
      toast.error("הביטול נכשל", { description: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog onOpenChange={(open) => { if (!open) setReason(""); }}>
      <AlertDialogTrigger asChild>
        <button type="button" disabled={busy} className={`inline-flex items-center gap-1.5 text-[13px] font-semibold text-destructive transition-opacity hover:opacity-70 disabled:opacity-40 ${className}`}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
          ביטול ההרצאה
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent dir="rtl" className="gap-6 rounded-2xl p-8 text-right sm:max-w-[560px]">
        <AlertDialogHeader className="space-y-3 text-right sm:text-right">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <Ban className="h-5 w-5" />
            </span>
            <AlertDialogTitle className="text-[22px] font-bold">לבטל את ההרצאה?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-[15px] leading-relaxed">
            ההרצאה תסומן כמבוטלת ותצא מרשימת הפניות הפתוחות, בקשות הזמינות הפתוחות ייסגרו,
            {invitedCount ? ` ו־${invitedCount} המרצים שהוזמנו יקבלו עדכון באפליקציה שההרצאה בוטלה` : " ועדיין לא הוזמנו מרצים"}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <CancelReasonSelect value={reason} onChange={setReason} />
        <AlertDialogFooter className="gap-2 border-t border-border pt-5 sm:justify-start">
          <AlertDialogAction onClick={cancel} disabled={!reason || busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">כן, לבטל</AlertDialogAction>
          <AlertDialogCancel>חזרה</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}