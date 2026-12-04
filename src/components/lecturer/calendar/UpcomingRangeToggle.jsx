import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "week", label: "השבוע ושבוע הבא" },
  { value: "month", label: "החודש הקרוב" },
];

// בחירת טווח הרשימה.
export default function UpcomingRangeToggle({ value, onChange }) {
  return (
    <div role="radiogroup" className="mb-6 flex flex-wrap gap-2">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full border px-4 py-1.5 text-[14px] font-semibold transition-colors duration-200",
            value === o.value
              ? "border-[#00707a] bg-[#e0f4f7] text-[#00707a]"
              : "border-[#d5e2e4] bg-white text-[#5d7378] hover:bg-[#f4f9f9]"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}