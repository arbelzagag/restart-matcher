import { Check } from "lucide-react";

// קבוצת אפשרויות בפאנל הסינון — כל אפשרות עם מספר המרצים שמתאימים לה.
export default function FilterOptionGroup({ def, selected, counts, onToggle }) {
  const opts = def.options.filter((o) => counts[o.value] > 0 || selected.includes(o.value));
  if (!opts.length) return null;
  return (
    <section className="border-b border-border py-4 last:border-0">
      <h3 className="mb-2.5 flex items-center gap-2 text-[14px] font-bold text-foreground">
        {def.label}
        {selected.length > 0 && (
          <span className="rounded-full bg-accent px-2 text-[12px] text-accent-foreground">{selected.length}</span>
        )}
      </h3>
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => {
          const on = selected.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(o.value)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold transition-colors ${
                on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {on && <Check className="h-3.5 w-3.5" />}
              {o.label}
              <span className={on ? "opacity-80" : "text-muted-foreground"}>{counts[o.value] || 0}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}