import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { dayCountText } from "@/lib/lectures";
import { formatDateLong } from "@/lib/lecturer-format";
import LectureRow from "./LectureRow";

// חלונית היום ביומן: כל ההרצאות של היום שנבחר, לפי שעה. לחיצה על הרצאה פותחת את עמוד הפנייה.
// אותה חלונית צד כמו ביומן המרצה (Sheet), ברוחב מלא במובייל.
export default function LectureDayPanel({ date, lectures, nameOf, today, onOpen, onClose }) {
  return (
    <Sheet open={!!date} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[440px]">
        {/* כפתור הסגירה של Sheet ממוקם בפינה הימנית (right-4) — ריווח בצד ימין ויישור לימין גם במסך רחב, כדי שלא יעלה על הכותרת. */}
        <SheetHeader className="border-b border-board-line py-4 pl-5 pr-12 text-right sm:text-right">
          <SheetTitle className="text-[18px] font-bold text-board-ink">{date ? formatDateLong(date) : ""}</SheetTitle>
          <SheetDescription className="text-[13px] text-board-muted">{dayCountText(lectures)}</SheetDescription>
        </SheetHeader>
        <ul className="flex flex-col gap-2 overflow-y-auto p-4">
          {lectures.map((l) => (
            <li key={l.id}>
              <LectureRow l={l} lecturerName={nameOf(l.lecturer)} today={today} onOpen={onOpen} compact />
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
