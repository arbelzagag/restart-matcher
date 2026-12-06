import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { stageByNum } from "@/lib/stages";

// אישור חזרה לשלב קודם — הנתונים והבקשות שנשלחו נשמרים; שיבוץ קיים משתחרר.
export default function BackStageDialog({ current, target, releasesLecturer, clearsAttendees, onConfirm, onCancel }) {
  return (
    <AlertDialog open={!!target} onOpenChange={(v) => !v && onCancel()}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader className="text-right">
          <AlertDialogTitle>חזרה ל״{target ? stageByNum(target).label : ""}״?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2 leading-relaxed">
              {target && current && (
                <p className="text-foreground">
                  מעבר מ״<span className="font-semibold">{stageByNum(current).label}</span>״ אל ״<span className="font-semibold">{stageByNum(target).label}</span>״
                </p>
              )}
              <p>כל הפרטים, האישורים, ההערות והבקשות שנשלחו למרצים נשמרים</p>
              {clearsAttendees && <p className="font-semibold text-foreground">סימון ״התקיימה״ ומספר המשתתפים בפועל יימחקו</p>}
              {releasesLecturer && <p className="font-semibold text-foreground">השיבוץ הנוכחי יבוטל, ואפשר יהיה לשבץ מחדש בהמשך</p>}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start">
          <AlertDialogAction onClick={onConfirm}>כן, לחזור</AlertDialogAction>
          <AlertDialogCancel>להישאר בשלב</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}