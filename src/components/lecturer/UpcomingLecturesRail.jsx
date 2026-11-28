import { useState } from "react";
import { UpcomingRailItem } from "@/components/lecturer/UpcomingRailItem";

export function UpcomingLecturesRail({ lectures }) {
  const [openId, setOpenId] = useState(null);

  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold text-foreground md:text-xl">הרצאות קרובות</h2>
      {lectures.length === 0 ? (
        <div className="rounded-2xl bg-accent p-6 text-[15px] text-accent-foreground">אין הרצאות קרובות בינתיים</div>
      ) : (
        <div className="space-y-1 rounded-[20px] bg-card p-2 shadow-[0_1px_2px_rgba(18,48,58,0.04),0_8px_24px_rgba(18,48,58,0.05)]">
          {lectures.map((l) => (
            <UpcomingRailItem key={l.id} lecture={l} open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

export default UpcomingLecturesRail;