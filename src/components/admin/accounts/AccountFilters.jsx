import { Search, X } from "lucide-react";
import FilterSelect from "./FilterSelect";

const SORTS = [
  { value: "recent", label: "פעילות אחרונה" },
  { value: "active", label: "הזדמנויות פעילות" },
  { value: "total", label: "מספר הזדמנויות" },
  { value: "name", label: "שם ארגון" },
];

// סרגל הסינון מעל הגריד: חיפוש, מאפייני לקוח, פעילות ומיון.
export default function AccountFilters({ search, setSearch, filters, setFilter, groups, sortBy, setSortBy, activeCount, onClear, shown, total }) {
  return (
    <div className="mb-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חיפוש לפי שם לקוח או איש קשר"
            className="h-11 w-full rounded-xl border border-border bg-background pr-10 pl-10 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="ניקוי חיפוש" className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 text-[14px]">
          <span className="text-muted-foreground">מיון:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-[14px] font-medium focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
        {groups.map((g) => (
          <FilterSelect key={g.key} label={g.label} value={filters[g.key]} onChange={(v) => setFilter(g.key, v)} options={g.options} />
        ))}
        <div className="mr-auto flex items-center gap-3 text-[13px] text-muted-foreground">
          <span>מוצגים {shown} מתוך {total}</span>
          {activeCount > 0 && (
            <button onClick={onClear} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-primary transition-colors hover:bg-accent">
              <X className="h-3.5 w-3.5" /> ניקוי סינון ({activeCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}