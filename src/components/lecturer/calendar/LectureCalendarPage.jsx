import { Loader2 } from "lucide-react";
import { useMyCalendar } from "@/lib/use-my-calendar";
import LectureCalendar from "@/components/lecturer/calendar/LectureCalendar";
import CalendarPageFrame from "@/components/lecturer/calendar/CalendarPageFrame";

// לשונית "לוח שנה" — הלוח הוא עיקר המסך.
export default function LectureCalendarPage() {
  const events = useMyCalendar();

  return (
    <CalendarPageFrame active="/lecturer/calendar">
      <div className="rounded-[18px] border border-[#d5e2e4] bg-white/70 p-4 shadow-[0_4px_16px_rgba(37,56,61,0.06)] md:p-6">
        {events === null ? (
          <div className="flex items-center justify-center py-24 text-[#5d7378]">
            <Loader2 className="h-6 w-6 animate-spin text-[#00ACC1]" />
            <span className="mr-3 text-[15px]">טוען את הלוח…</span>
          </div>
        ) : (
          <LectureCalendar events={events} wide />
        )}
      </div>
    </CalendarPageFrame>
  );
}