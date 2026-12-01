import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useMyCalendar } from "@/lib/use-my-calendar";
import { listMyLectures } from "@/lib/view-fns";
import LectureCalendar from "@/components/lecturer/calendar/LectureCalendar";
import { UpcomingLecturesRail } from "@/components/lecturer/UpcomingLecturesRail";

// מסך "לוח הרצאות" — הלוח הוא עיקר המסך, ומתחת לפירוט היום: ההרצאות הקרובות.
export default function LectureCalendarPage() {
  const events = useMyCalendar();
  const [upcoming, setUpcoming] = useState([]);

  useEffect(() => {
    listMyLectures().then((l) => setUpcoming(l.upcoming));
  }, []);

  return (
    <div className="min-h-screen bg-[#EEF4F4] px-5 py-8 md:px-10 md:py-10 lg:px-16">
      <div className="mx-auto max-w-[1180px]">
        <header className="mb-6">
          <h1 className="m-0 text-[28px] font-bold text-[#25383D] md:text-[34px]">לוח הרצאות</h1>
          <p className="mt-1 text-[#5d7378]">ההרצאות שנקבעו לך והפניות הפתוחות, לפי תאריך.</p>
        </header>
        <div className="rounded-[18px] border border-[#d5e2e4] bg-white/70 p-4 shadow-[0_4px_16px_rgba(37,56,61,0.06)] md:p-6">
          {events === null ? (
            <div className="flex items-center justify-center py-24 text-[#5d7378]">
              <Loader2 className="h-6 w-6 animate-spin text-[#00ACC1]" />
              <span className="mr-3 text-[15px]">טוען את הלוח…</span>
            </div>
          ) : (
            <LectureCalendar events={events} wide footer={<UpcomingLecturesRail lectures={upcoming} />} />
          )}
        </div>
      </div>
    </div>
  );
}