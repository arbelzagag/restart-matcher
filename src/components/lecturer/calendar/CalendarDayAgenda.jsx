import { MapPin, Clock, Building2 } from "lucide-react";
import { KINDS } from "@/lib/calendar-kinds";
import { formatDateLong } from "@/lib/lecturer-format";

// פרטי האירועים של היום שנבחר.
export default function CalendarDayAgenda({ date, events, highlightId }) {
  return (
    <section aria-live="polite">
      <h3 className="mb-3 text-[17px] font-bold text-[#25383D]">{formatDateLong(date)}</h3>
      {events.length === 0 ? (
        <p className="rounded-xl bg-[#EEF4F4] px-4 py-3 text-[15px] text-[#5d7378]">אין הרצאות או פניות ביום הזה.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {events.map((e) => {
            const { icon: Icon, chip, bar, label } = KINDS[e.kind];
            return (
              <li
                key={e.id}
                className={`rounded-xl border border-[#e3ecee] border-r-4 bg-white px-4 py-3 ${bar} ${e.id === highlightId ? "shadow-[0_0_0_2px_rgba(217,154,30,0.45)]" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="m-0 font-semibold text-[#25383D]">{e.topic || "נושא יימסר בהמשך"}</p>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${chip}`}>
                    <Icon className="h-3 w-3" aria-hidden />
                    {label}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#5d7378]">
                  {e.time && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{e.time}</span>}
                  {e.org && <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{e.org}</span>}
                  {e.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{e.location}</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}