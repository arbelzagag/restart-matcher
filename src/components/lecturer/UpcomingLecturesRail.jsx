import { useState } from "react";
import { UpcomingRailItem } from "@/components/lecturer/UpcomingRailItem";

export function UpcomingLecturesRail({ lectures }) {
  const [openId, setOpenId] = useState(null);

  return (
    <section className="rounded-2xl bg-[#25383D] p-7 text-white shadow-[0_10px_30px_rgba(37,56,61,0.2)]">
      <h2 className="mb-5 text-[20px] font-bold leading-[1.2] md:text-[22px]">הרצאות קרובות</h2>
      {lectures.length === 0 ? (
        <p className="text-sm text-[#b8d0d4]">אין הרצאות קרובות בינתיים</p>
      ) : (
        <div>
          {lectures.map((l) => (
            <UpcomingRailItem key={l.id} lecture={l} open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

export default UpcomingLecturesRail;