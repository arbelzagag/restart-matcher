import { Search, Plus, X } from "lucide-react";
import BoardFilterChips from "./BoardFilterChips";
import CategorySelect from "./CategorySelect";

// שורת הכותרת: כותרת וסיכום, מסננים תפעוליים, קטגוריה, חיפוש, ניקוי סינון ופנייה חדשה.
// totals — סיכום כל הפניות הפעילות; counts — המונים על המסננים לפי הקטגוריה והחיפוש הנוכחיים.
export default function BoardToolbar({ counts, totals, filter, setFilter, category, setCategory, query, setQuery, onClear, onNew }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="me-auto flex items-baseline gap-2">
        <h1 className="text-[24px] font-bold leading-tight text-foreground">לוח ראשי</h1>
        <p className="text-[12.5px] text-muted-foreground">{totals.all} פניות פעילות · {totals.mine} דורשות את טיפולך</p>
      </div>
      <BoardFilterChips counts={counts} filter={filter} setFilter={setFilter} />
      <CategorySelect value={category} onChange={setCategory} />
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="חיפוש לקוח או נושא"
          className="h-9 w-52 rounded-lg border border-border bg-card ps-9 pe-3 text-[13.5px] outline-none focus:border-primary"
        />
      </div>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
        >
          <X className="h-3.5 w-3.5" /> ניקוי סינון
        </button>
      )}
      <button type="button" onClick={onNew} className="btn-primary h-9 rounded-lg px-3 text-[13.5px]">
        <Plus className="h-4 w-4" /> פנייה חדשה
      </button>
    </div>
  );
}