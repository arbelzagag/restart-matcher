import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { stageByNum } from "@/lib/stages";

// אישור לפני הסרת V שמחזירה את הפנייה לשלב קודם. ביטול משאיר הכל כמו שהיה.
export default function UnconfirmDialog({ label, targetStage, releasesLecturer, onConfirm, onCancel }) {
  const target = stageByNum(targetStage);
  return (
    <AlertDialog open={!!label} onOpenChange={(o) => !o && onCancel()}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right sm:text-right">
          <AlertDialogTitle>להסיר את האישור מ״{label}״?</AlertDialogTitle>
          <AlertDialogDescription>
            בטוח שתרצה להסיר? זה יחזיר את הפנייה לשלב {target.num} — ״{target.label}״ בתהליך. הערך שהוזן, שאר האישורים ובקשות הזמינות שנשלחו נשמרים.
            {releasesLecturer && " השיבוץ הנוכחי יבוטל, ואפשר יהיה לשבץ מחדש בהמשך."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm}>הסרה וחזרה לשלב {target.num}</AlertDialogAction>
          <AlertDialogCancel>ביטול</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}