import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Ban, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { adminCancelLecture } from "@/lib/inquiry-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";
import CancelReasonPicker from "@/components/admin/CancelReasonPicker";
import { actionErrorText } from "@/lib/action-error";

// ביטול בכל שלב — עם אישור. לפני שיבוץ: ״ביטול הפנייה״; אחרי שיבוץ: ״ביטול ההרצאה״.
// מה קורה בפועל: הפנייה יוצאת מהלוח ונשמרת עם סיבת הביטול, בקשות הזמינות הפתוחות נסגרות,
// ומרצים שקיבלו בקשה מקבלים הודעה באפליקציה.
export default function CancelLectureButton({ opportunityId, invitedCount = 0, assigned = false, className = "" }) {
  const noun = assigned ? "ההרצאה" : "הפנייה";
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  // המרצה ביטל, אבל הלקוח אולי עוד רוצה — מזכירים שאפשר להחליף.
  const suggestSwap = assigned && reason === "lecturer_cancelled";
  const navigate = useNavigate();
  const { reload } = useOpportunityStore();

  const cancel = async () => {
    setBusy(true);
    try {
      if (!reason) return;
      const res = await adminCancelLecture({ data: { id: opportunityId, loss_reason: reason, note: note.trim() || undefined } });
      if (!res?.ok) return toast.error("הביטול נכשל", { description: Object.values(res?.errors || {})[0] });
      toast.success(`${noun} בוטלה`, { description: invitedCount ? invitedCount === 1 ? "נשלחה למרצה הודעה באפליקציה" : "נשלחה למרצים הודעה באפליקציה" : undefined });
      await reload();
      navigate({ to: "/" });
    } catch (e) {
      toast.error("הביטול נכשל", { description: actionErrorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog onOpenChange={(open) => { if (!open) { setReason(""); setNote(""); } }}>
      <AlertDialogTrigger asChild>
        <button type="button" disabled={busy} className={`inline-flex items-center gap-1.5 text-[13px] font-semibold text-destructive transition-opacity hover:opacity-70 disabled:opacity-40 ${className}`}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />}
          ביטול {noun}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent dir="rtl" className="max-h-[92dvh] gap-5 overflow-y-auto rounded-2xl p-6 text-right sm:max-w-[600px] sm:p-8">
        <AlertDialogHeader className="space-y-3 text-right sm:text-right">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <Ban className="h-5 w-5" />
            </span>
            <AlertDialogTitle className="text-[22px] font-bold">לבטל את {noun}?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-[15px] leading-relaxed">
            {/* במקום ההסבר, ולא בשורה נוספת — כדי שהחלון לא יזוז בזמן שבוחרים. */}
            {suggestSwap ? (
              <span role="status" className="font-semibold text-foreground">הלקוח עדיין רוצה הרצאה? אפשר להחליף מרצה בלי לבטל: סוגרים את החלון, ובוחרים ״החלפת מרצה״ בתפריט שליד שם המרצה.</span>
            ) : (
              <>
                {noun} תצא מהלוח הראשי ותישמר ב״הרצאות״, תחת ״לא יצאו לפועל״. אפשר להחזיר אותה בכל רגע.
                {invitedCount
                  ? invitedCount === 1
                    ? " בקשת הזמינות תיסגר, ותישלח למרצה הודעה באפליקציה על הביטול."
                    : ` בקשות הזמינות הפתוחות ייסגרו, ותישלח הודעה באפליקציה ל־${invitedCount} מרצים.`
                  : " עדיין לא נשלחו בקשות זמינות למרצים."}
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <CancelReasonPicker value={reason} onChange={setReason} note={note} onNote={setNote} />
        <AlertDialogFooter className="gap-2 border-t border-border pt-5 sm:justify-start">
          <AlertDialogAction onClick={cancel} disabled={!reason || busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">כן, לבטל</AlertDialogAction>
          <AlertDialogCancel>חזרה</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}