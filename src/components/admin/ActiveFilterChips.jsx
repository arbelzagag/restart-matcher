import { X } from "lucide-react";
import { clearGroups } from "@/lib/lecturer-pool-filters";

// המסננים הפעילים כתגיות — הסרה בלחיצה, וניקוי של הכל.
export default function ActiveFilterChips({ defs, filters, onChange }) {
  const chips = defs.flatMap((d) =>
    filters[d.key].map((v) => ({ key: d.key, value: v, group: d.label, label: d.options.find((o) => o.value === v)?.label || v }))
  );
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <span key={`${c.key}-${c.value}`} className="inline-flex h-8 items-center gap-1 rounded-full bg-accent pl-1.5 pr-3 text-[13px] font-semibold text-accent-foreground">
          <span className="font-normal opacity-75">{c.group}:</span>
          {c.label}
          <button
            type="button"
            aria-label={`הסרת ${c.label}`}
            onClick={() => onChange({ ...filters, [c.key]: filters[c.key].filter((x) => x !== c.value) })}
            className="rounded-full p-0.5 hover:bg-primary/15"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </span>
      ))}
      <button type="button" onClick={() => onChange(clearGroups(filters))} className="text-[13px] font-semibold text-primary underline-offset-2 hover:underline">
        ניקוי הכל
      </button>
    </div>
  );
}