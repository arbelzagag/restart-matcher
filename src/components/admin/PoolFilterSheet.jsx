import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import FilterOptionGroup from "@/components/admin/FilterOptionGroup";
import { optionCounts, toggleIn, clearGroups, activeGroupCount } from "@/lib/lecturer-pool-filters";

// פאנל סינון צדדי — הסינון חל מיד, והכפתור למטה מראה כמה מרצים יוצגו.
export default function PoolFilterSheet({ open, onOpenChange, defs, filters, onChange, base, resultCount }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[420px]">
        <SheetHeader className="border-b border-border py-5 pl-6 pr-12 text-right sm:text-right">
          <SheetTitle className="text-[20px]">סינון מרצים</SheetTitle>
          <SheetDescription>אפשר לבחור כמה אפשרויות בכל קבוצה, המספר ליד כל אפשרות הוא כמות המרצים</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6">
          {defs.map((d) => (
            <FilterOptionGroup
              key={d.key}
              def={d}
              selected={filters[d.key]}
              counts={optionCounts(base, d)}
              onToggle={(v) => onChange({ ...filters, [d.key]: toggleIn(filters[d.key], v) })}
            />
          ))}
        </div>
        <div className="flex gap-2 border-t border-border px-6 py-4">
          <button type="button" className="btn-ghost" disabled={!activeGroupCount(defs, filters)} onClick={() => onChange(clearGroups(filters))}>
            ניקוי
          </button>
          <button type="button" className="btn-primary flex-1" onClick={() => onOpenChange(false)}>
            הצגת {resultCount} מרצים
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}