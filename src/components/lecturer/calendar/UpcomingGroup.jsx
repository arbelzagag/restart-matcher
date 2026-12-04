import { UpcomingRailItem } from "@/components/lecturer/UpcomingRailItem";

// קבוצת הרצאות בתוך הרשימה (השבוע הזה / שבוע הבא / בהמשך החודש).
export default function UpcomingGroup({ title, items }) {
  return (
    <section>
      <div className="mb-3 flex items-center gap-3 border-b border-[#e3eced] pb-2">
        <h2 className="m-0 text-[19px] font-bold text-[#25383D]">{title}</h2>
        <span className="rounded-full bg-[#e0f4f7] px-2.5 py-0.5 text-[13px] font-semibold text-[#00808f]">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="rounded-xl bg-[#f4f9f9] px-4 py-5 text-center text-[15px] text-[#5d7378]">אין הרצאות בתקופה הזו</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((l) => (
            <UpcomingRailItem key={l.id} lecture={l} />
          ))}
        </div>
      )}
    </section>
  );
}