import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// אישור לפני ביטול בקשת הזמינות של מרצה אחד — הדיאלוג נשלט מבחוץ (מתפריט הפעולות).
export default function CancelInviteButton({ name, open, onOpenChange, onConfirm, disabled }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>לבטל את בקשת הזמינות שנשלחה ל־{name}?</AlertDialogTitle>
          <AlertDialogDescription>
            הביטול חל רק על בקשת הזמינות של {name} — לא על ההרצאה עצמה. שאר המרצים והפנייה לא משתנים.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-start">
          <AlertDialogAction onClick={onConfirm} disabled={disabled} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            ביטול בקשת הזמינות
          </AlertDialogAction>
          <AlertDialogCancel>חזרה</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}