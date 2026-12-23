import { cn } from "@/lib/utils";

// ״מה המצב עכשיו?״ — גלולות קטנות ושקטות; המצב הנוכחי מסומן מראש.
export default function OutcomeChips({ options, value, onChange }) {
  return (
    <div>
      <div className="mb-1 text-[11.5px] font-medium text-muted-foreground">מה המצב עכשיו?</div>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="מה המצב עכשיו?">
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
                "rounded-full border px-2.5 py-0.5 text-[12px] font-medium transition-colors",
                on ? "border-primary/40 bg-accent text-primary" : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground"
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
