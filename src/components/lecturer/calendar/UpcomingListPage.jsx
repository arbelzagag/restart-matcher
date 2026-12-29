import { useEffect, useState } from "react";
import { RowsSkeleton } from "@/components/Rows";
import { listMyLectures } from "@/lib/view-fns";
import { groupUpcoming } from "@/lib/upcoming-ranges";
import UpcomingRangeToggle from "@/components/lecturer/calendar/UpcomingRangeToggle";
import UpcomingGroup from "@/components/lecturer/calendar/UpcomingGroup";

// לשונית "רשימת הרצאות קרובות" — השבוע הזה ושבוע הבא, או החודש הקרוב.
export default function UpcomingListPage() {
  const [lectures, setLectures] = useState(null);
  const [range, setRange] = useState("week");

  useEffect(() => {
    listMyLectures().then((l) => setLectures(l.upcoming));
  }, []);

  const groups = lectures ? groupUpcoming(lectures, range) : [];

  return (
      <div className="max-w-[860px] rounded-[18px] border border-[#d5e2e4] bg-white p-5 shadow-[0_4px_16px_rgba(37,56,61,0.06)] md:p-7">
        <UpcomingRangeToggle value={range} onChange={setRange} />
        {lectures === null ? (
          <RowsSkeleton rows={4} size="lg" head={false} tail={1} />
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <UpcomingGroup key={g.key} title={g.title} items={g.items} />
            ))}
          </div>
        )}
      </div>
  );
}