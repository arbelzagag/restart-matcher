import { useMyCalendar } from "@/lib/use-my-calendar";
import { CalendarSkeleton } from "@/components/lecturer/calendar/CalendarSkeleton";
import LectureCalendar from "@/components/lecturer/calendar/LectureCalendar";

// לשונית "לוח שנה" — הלוח הוא עיקר המסך.
export default function LectureCalendarPage() {
  const events = useMyCalendar();

  return (
      <div className="rounded-[18px] border border-[#d5e2e4] bg-white/70 p-4 shadow-[0_4px_16px_rgba(37,56,61,0.06)] md:p-6">
        {events === null ? (
          <CalendarSkeleton />
        ) : (
          <LectureCalendar events={events} />
        )}
      </div>
  );
}