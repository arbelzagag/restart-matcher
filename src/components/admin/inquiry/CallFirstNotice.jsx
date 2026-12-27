import { Lock } from "lucide-react";

// ממתינה לשיחה: למה עוד אי אפשר לשלוח בקשות זמינות, ואיפה פותחים את זה. שיבוץ ישיר (⋯) של חן פתוח גם עכשיו.
export default function CallFirstNotice() {
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700" aria-hidden="true">
        <Lock className="h-4 w-4" />
      </span>
      <div className="min-w-0 text-[13.5px] text-foreground">
        <p className="font-bold">אי אפשר לשלוח בקשות זמינות עדיין: השיחה עם הלקוח עוד לא התקיימה</p>
        <p className="mt-0.5 text-muted-foreground">
          אחרי השיחה מסמנים ״השיחה התקיימה״ (בצד, מתחת ל״ביטול הפנייה״), ואז נפתחת שליחת בקשות הזמינות. שיבוץ ישיר למרצה שכבר דיברתם איתו אפשר גם עכשיו, דרך ⋯ בכרטיס המרצה.
        </p>
      </div>
    </div>
  );
}
