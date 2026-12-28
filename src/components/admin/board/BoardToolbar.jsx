import { Search, Plus, X } from "lucide-react";
import BoardFilterChips from "./BoardFilterChips";
import CategorySelect from "./CategorySelect";

// שורת הכותרת: מימין הכותרת והסיכום; משמאל המסננים, הקטגוריה, החיפוש, ניקוי הסינון ו״פנייה חדשה״ — בקצה השמאלי.
// החיפוש, הניקוי ו״פנייה חדשה״ נשארים יחד גם כשהשורה נשברת ברוחב מצומצם.
// totals — סיכום כל הפניות הפעילות; counts — המונים על המסננים לפי הקטגוריה והחיפוש הנוכחיים.
export default function BoardToolbar({ counts, totals, filter, setFilter, category, setCategory, query, setQuery, onClear, onNew }) {
  // במחשב הפעמון צף בפינה השמאלית העליונה — משאירים לו מקום (lg:pe-11).
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:pe-11">
      <div className="me-auto min-w-0">
        <h1 className="text-[22px] font-bold leading-tight text-foreground">לוח ראשי</h1>
        <p className="text-[12.5px] leading-snug text-muted-foreground">{totals.all} פניות פעילות · {totals.mine} דורשות את טיפולך</p>
      </div>
      <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
        <BoardFilterChips counts={counts} filter={filter} setFilter={setFilter} />
        <CategorySelect value={category} onChange={setCategory} />
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לקוח, נושא או מספר פנייה"
              className="h-9 w-60 rounded-lg border border-border bg-card ps-9 pe-3 text-[13.5px] outline-none focus:border-primary"
            />
          </div>
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
            >
              <X className="h-3.5 w-3.5" /> ניקוי סינון
            </button>
          )}
          <button type="button" onClick={onNew} className="btn-primary h-9 shrink-0 rounded-lg px-3 text-[13.5px]">
            <Plus className="h-4 w-4" /> פנייה חדשה
          </button>
        </div>
      </div>
    </div>
  );
}