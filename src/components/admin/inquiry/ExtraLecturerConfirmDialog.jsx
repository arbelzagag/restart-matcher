import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const B = ({ children }) => <span className="font-semibold text-foreground">{children}</span>;

// אזהרה לפני זימון מרצה נוסף כשהלקוח ביקש מרצה מסוים — מבהירה בדיוק למי תישלח בקשה.
export default function ExtraLecturerConfirmDialog({ open, preferredNames = [], pendingPreferredNames = [], sentPreferredNames = [], extraNames = [], onConfirm, onCancel }) {
  const extra = extraNames.join(", ");
  const total = pendingPreferredNames.length + extraNames.length;
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>הלקוח כבר בחר מרצה</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 leading-relaxed">
              <p>הלקוח ביקש במפורש את <B>{preferredNames.join(", ")}</B>. לשלוח בקשת זמינות גם ל־<B>{extra}</B>?</p>
              {pendingPreferredNames.length > 0 && (
                <p className="text-[13px]">{total > 2 ? "הבקשה תישלח לכולם." : "הבקשה תישלח לשניהם."}</p>
              )}
              {sentPreferredNames.length > 0 && !pendingPreferredNames.length && (
                <p className="text-[13px]">ל־{sentPreferredNames.join(", ")} כבר נשלחה בקשה. עכשיו תישלח בקשה רק ל־{extra}.</p>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm}>שלח בכל זאת</AlertDialogAction>
          <AlertDialogCancel>לא עכשיו</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}