import { Search, X } from "lucide-react";
import FilterSelect from "./FilterSelect";

// שורה אחת מעל הטבלה: חיפוש ומאפייני לקוח. המיון — בלחיצה על שם עמודה.
export default function AccountFilters({ search, setSearch, filters, setFilter, groups, activeCount, onClear, shown, total, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-[280px]">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="חיפוש לקוח"
          placeholder="חיפוש לפי שם לקוח או איש קשר"
          className="h-10 w-full rounded-lg border border-border bg-card pe-9 ps-9 text-[14px] outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
        />
        {search && (
          <button type="button" onClick={() => setSearch("")} aria-label="ניקוי חיפוש" className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {groups.map((g) => (
        <FilterSelect key={g.key} label={g.label} value={filters[g.key]} onChange={(v) => setFilter(g.key, v)} options={g.options} />
      ))}
      <div className="ms-auto flex items-center gap-3 text-[13px] text-muted-foreground">
        {(activeCount > 0 || search) && shown !== total && <span>{shown} מתוך {total}</span>}
        {activeCount > 0 && (
          <button type="button" onClick={onClear} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-primary transition-colors hover:bg-accent">
            <X className="h-3.5 w-3.5" aria-hidden="true" /> ניקוי סינון
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
