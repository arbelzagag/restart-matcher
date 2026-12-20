import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { dayCountText } from "@/lib/lectures";
import { formatDateLong } from "@/lib/lecturer-format";
import LectureDayTimeline from "./LectureDayTimeline";

// חלונית היום ביומן: ציר שעות עם כל ההרצאות של היום שנבחר. לחיצה על הרצאה פותחת את עמוד הפנייה.
// אותה חלונית צד כמו ביומן המרצה (Sheet), ברוחב מלא במובייל ורחבה מעט יותר במסך רחב — כדי שיהיה מקום
// להרצאות חופפות זו לצד זו.
export default function LectureDayPanel({ date, lectures, nameOf, onOpen, onClose }) {
  return (
    <Sheet open={!!date} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[520px]">
        {/* כפתור הסגירה של Sheet ממוקם בפינה הימנית (right-4) — ריווח בצד ימין ויישור לימין גם במסך רחב, כדי שלא יעלה על הכותרת. */}
        <SheetHeader className="border-b border-board-line py-4 pl-5 pr-12 text-right sm:text-right">
          <SheetTitle className="text-[18px] font-bold text-board-ink">{date ? formatDateLong(date) : ""}</SheetTitle>
          <SheetDescription className="text-[13px] text-board-muted">{dayCountText(lectures)}</SheetDescription>
        </SheetHeader>
        {date && <LectureDayTimeline key={date} lectures={lectures} nameOf={nameOf} onOpen={onOpen} />}
      </SheetContent>
    </Sheet>
  );
}
