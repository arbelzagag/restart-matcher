import { X, Plus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { optionsOf } from "@/lib/enum-labels";
import { FORMAT_LABELS, PAY_TYPES } from "@/lib/reports";

// מסננים ככפתורים קטנים: מסנן פעיל מוצג כצ׳יפ עם ✕, ו״הוספת מסנן״ פותח את כל האפשרויות.
export default function FilterBar({ filters, lecturers, onChange }) {
  const defs = [
    { key: "lecturer", label: "מרצה", options: lecturers.map((l) => ({ value: l.id, label: l.full_name || "ללא שם" })).sort((a, b) => a.label.localeCompare(b.label, "he")) },
    { key: "category", label: "סוג לקוח", options: optionsOf("account_category") },
    { key: "source", label: "מקור הפנייה", options: optionsOf("lead_source") },
    { key: "format", label: "פורמט", options: Object.entries(FORMAT_LABELS).map(([value, label]) => ({ value, label })) },
    { key: "payType", label: "בתשלום או בהתנדבות", options: Object.entries(PAY_TYPES).map(([value, label]) => ({ value, label })) },
  ];
  const active = defs.filter((d) => filters[d.key]);
  const set = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[14px] text-muted-foreground">מסננים:</span>
      {!active.length && <span className="text-[14px] text-muted-foreground">כל הפניות</span>}
      {active.map((d) => (
        <span key={d.key} className="inline-flex h-9 items-center gap-1 rounded-full border border-primary/30 bg-accent pe-1 ps-3 text-[14px] font-semibold text-accent-foreground">
          {d.label}: {d.options.find((o) => o.value === filters[d.key])?.label || "—"}
          <button type="button" aria-label={`הסרת המסנן ${d.label}`} onClick={() => set(d.key, "")} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-background/70">
            <X className="h-3.5 w-3.5" />
          </button>
        </span>
      ))}
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-border bg-card px-3 text-[14px] font-semibold hover:border-primary/50">
            <Plus className="h-4 w-4" /> הוספת מסנן
          </button>
        </PopoverTrigger>
        <PopoverContent dir="rtl" align="start" className="w-[300px] space-y-3 p-4">
          {defs.map((d) => (
            <label key={d.key} className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              {d.label}
              <select value={filters[d.key]} onChange={(e) => set(d.key, e.target.value)} className="h-10 rounded-lg border border-border bg-background px-2 text-[15px] text-foreground">
                <option value="">הכל</option>
                {d.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
