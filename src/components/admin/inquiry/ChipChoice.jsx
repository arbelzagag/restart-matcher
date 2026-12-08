import { cn } from "@/lib/utils";

// בחירה אחת מתוך רשימה קצרה — כפתורי גלולה קומפקטיים.
export default function ChipChoice({ label, options, value, onChange }) {
  return (
    <div>
      <div className="mb-1 text-[12px] font-semibold text-muted-foreground">{label}</div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const on = value === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.key)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[12.5px] font-semibold transition-colors",
                on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-accent"
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}