import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

// אזהרה לפני זימון מרצים נוספים כשהלקוח ביקש מרצה מסוים. המרצה המבוקש מצורף אוטומטית.
export default function ExtraLecturerConfirmDialog({ open, preferredNames = [], extraNames = [], onConfirm, onCancel }) {
  return (
    <AlertDialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>הלקוח כבר בחר מרצה</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 leading-relaxed">
              <p>
                הלקוח ביקש במפורש את <span className="font-semibold text-foreground">{preferredNames.join(", ")}</span>.
                לשלוח בקשת זמינות גם ל<span className="font-semibold text-foreground">{extraNames.join(", ")}</span>?
              </p>
              <p className="text-[13px]">
                {preferredNames.length > 1 ? "המרצים שהלקוח ביקש יקבלו" : `${preferredNames[0]} יקבל/תקבל`} את הבקשה במקביל, כדי שהבחירה של הלקוח תישאר בתמונה.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm}>שליחה לכולם</AlertDialogAction>
          <AlertDialogCancel>לא עכשיו</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}