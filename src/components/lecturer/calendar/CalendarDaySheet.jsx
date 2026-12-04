import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { formatDateLong } from "@/lib/lecturer-format";
import CalendarDayTimeline from "@/components/lecturer/calendar/CalendarDayTimeline";

// חלונית צד שכבתית עם תצוגת השעות של היום שנבחר.
export default function CalendarDaySheet({ date, events, highlightId, onClose }) {
  return (
    <Sheet open={!!date} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[420px]">
        <SheetHeader className="border-b border-[#e3ecee] px-5 py-4 text-start">
          <SheetTitle className="text-[18px] font-bold text-[#25383D]">{date ? formatDateLong(date) : ""}</SheetTitle>
          <SheetDescription className="text-[13px] text-[#5d7378]">
            {events.length ? `${events.length} אירועים ביום הזה` : "אין הרצאות או פניות ביום הזה"}
          </SheetDescription>
        </SheetHeader>
        {date && <CalendarDayTimeline key={date} events={events} highlightId={highlightId} />}
      </SheetContent>
    </Sheet>
  );
}