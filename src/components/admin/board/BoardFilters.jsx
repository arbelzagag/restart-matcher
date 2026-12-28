import { X } from "lucide-react";
import BoardFilterChips from "./BoardFilterChips";
import CategorySelect from "./CategorySelect";

// שורת הסינון, ישר מעל העמודות: מסנני המיקוד עם המונים, ניקוי כשיש סינון פעיל, ובקצה השמאלי — הקטגוריה.
export default function BoardFilters({ counts, filter, setFilter, category, setCategory, onClear }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <BoardFilterChips counts={counts} filter={filter} setFilter={setFilter} />
      {onClear && (
        <button type="button" onClick={onClear} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent">
          <X className="h-3.5 w-3.5" aria-hidden="true" /> ניקוי סינון
        </button>
      )}
      <div className="ms-auto"><CategorySelect value={category} onChange={setCategory} /></div>
    </div>
  );
}
