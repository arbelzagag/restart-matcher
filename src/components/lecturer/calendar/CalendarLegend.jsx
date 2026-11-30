import { KINDS, KIND_ORDER } from "@/lib/calendar-kinds";

export default function CalendarLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="מקרא">
      {KIND_ORDER.map((k) => {
        const { label, icon: Icon, chip } = KINDS[k];
        return (
          <li key={k} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold ${chip}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden />
            {label}
          </li>
        );
      })}
    </ul>
  );
}