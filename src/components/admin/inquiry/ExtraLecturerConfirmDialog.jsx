import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

// אזהרה לפני זימון מרצים נוספים כשהלקוח ביקש מרצה מסוים. המרצה המבוקש מצורף אוטומטית.
export default function ExtraLecturerConfirmDialog({ open, preferredNames = [], extraNames = [], onConfirm, onCancel }) {
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>הלקוח ביקש מרצה מסוים</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 leading-relaxed">
              <p>
                הלקוח בחר את <span className="font-semibold text-foreground">{preferredNames.join(", ")}</span>.
                בטוח שברצונך לשלוח בקשת זמינות גם ל־<span className="font-semibold text-foreground">{extraNames.join(", ")}</span>?
              </p>
              <p className="text-[13px]">המרצה שהלקוח ביקש יקבל את הבקשה יחד איתם, אם עוד לא קיבל.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm}>כן, לשלוח</AlertDialogAction>
          <AlertDialogCancel>ביטול</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}