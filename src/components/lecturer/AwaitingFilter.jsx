import { cn } from "@/lib/utils";

const OPTIONS = [
  { key: "all", label: "הכל" },
  { key: "available", label: "רק זמינות שאישרתי" },
];

// סינון רשימת ההמתנה לשיבוץ: כל התשובות או רק אלה שאושרה בהן זמינות.
export default function AwaitingFilter({ value, onChange, counts }) {
  return (
    <div role="radiogroup" aria-label="סינון תשובות" className="mb-4 inline-flex rounded-full border border-[#d5e2e4] bg-white p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "rounded-full px-4 py-1.5 text-[14px] font-semibold transition-colors",
            value === o.key ? "bg-[#00808f] text-white" : "text-[#5d7378] hover:bg-[#e0f4f7]"
          )}
        >
          {o.label} ({counts[o.key]})
        </button>
      ))}
    </div>
  );
}