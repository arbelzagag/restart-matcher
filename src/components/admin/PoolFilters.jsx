import { X } from "lucide-react";
import { EMPTY_FILTERS } from "@/lib/lecturer-pool-filters";

// שורת מסננים למאגר המרצים — כל מסנן הוא רשימה נפתחת, עם ניקוי של הכל.
export default function PoolFilters({ defs, filters, onChange }) {
  const activeCount = Object.values(filters).filter(Boolean).length;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {defs.map((d) => {
        const on = !!filters[d.key];
        return (
          <select
            key={d.key}
            aria-label={d.label}
            value={filters[d.key]}
            onChange={(e) => onChange({ ...filters, [d.key]: e.target.value })}
            className={`h-10 cursor-pointer rounded-full border px-4 text-[14px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/30 ${
              on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-accent"
            }`}
          >
            <option value="">{d.label}: הכל</option>
            {d.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        );
      })}
      {activeCount > 0 && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTERS)}
          className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-[14px] font-semibold text-primary hover:bg-accent"
        >
          <X className="h-4 w-4" /> ניקוי מסננים ({activeCount})
        </button>
      )}
    </div>
  );
}