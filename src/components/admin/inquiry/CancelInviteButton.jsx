import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// ביטול בקשת הזמינות למרצה אחד, עם אישור לפני הביצוע.
export default function CancelInviteButton({ name, onConfirm, disabled }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" disabled={disabled} className="h-8 shrink-0 px-2 text-[12px] font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-destructive hover:underline disabled:opacity-40">
          ביטול הבקשה
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>לבטל את בקשת הזמינות שנשלחה ל־{name}?</AlertDialogTitle>
          <AlertDialogDescription>הביטול חל רק על הבקשה של {name}. שאר המרצים והפנייה לא משתנים.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">כן, לבטל</AlertDialogAction>
          <AlertDialogCancel>להשאיר את הבקשה</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}