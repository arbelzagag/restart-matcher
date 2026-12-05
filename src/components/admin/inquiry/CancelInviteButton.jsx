import { X } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// ביטול בקשת הזמינות למרצה אחד, עם אישור לפני הביצוע.
export default function CancelInviteButton({ name, onConfirm, disabled }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" disabled={disabled} title="ביטול הבקשה" className="flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40">
          <X className="h-3.5 w-3.5" /> ביטול
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>לבטל את הבקשה ל{name}?</AlertDialogTitle>
          <AlertDialogDescription>הבקשה תוסר מיד מהמסך ומהלוח של המרצה, ולא תופיע אצלו בהיסטוריה. שאר המרצים והפנייה לא משתנים.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">ביטול הבקשה</AlertDialogAction>
          <AlertDialogCancel>חזרה</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}