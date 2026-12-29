import RestoryWordmark from "@/components/RestoryWordmark";
import IsraelClock from "./IsraelClock";
import { Search, Plus } from "lucide-react";

// שורת הכותרת: מימין הכותרת והסיכום; לידם החיפוש, ובקצה השמאלי ״פנייה חדשה״. בלי setQuery (בזמן טעינה) — החיפוש כבוי. המסננים — בשורה שמעל העמודות (BoardFilters).
export default function BoardToolbar({ query, setQuery, onNew }) {
  // במחשב הפעמון צף בפינה השמאלית העליונה — משאירים לו מקום (lg:pe-[46px]).
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:h-11 lg:flex-nowrap lg:pe-[46px]">
      <RestoryWordmark className="board-hero-word hidden border-s border-board-ink/20 ps-4 text-[21px] lg:inline-flex" />
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold leading-tight text-foreground">לוח ראשי</h1>
        <IsraelClock />
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 lg:ms-3">
        <div className="relative me-auto min-w-0 flex-1 sm:flex-none">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="חיפוש פנייה"
            placeholder="חיפוש לקוח או מספר פנייה"
            disabled={!setQuery}
            className="h-10 w-full rounded-lg border border-border bg-card ps-9 pe-3 text-[13.5px] outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 sm:w-64"
          />
        </div>
        <button type="button" onClick={onNew} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" /> פנייה חדשה
        </button>
      </div>
    </div>
  );
}
