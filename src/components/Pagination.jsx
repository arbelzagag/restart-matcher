// ניווט עמודים עם מספרי עמודים ובחירת גודל עמוד (10 / 20 / 50). ברירת המחדל 10 — עמוד אחד שנכנס במסך כמעט בלי גלילה.
import { ChevronRight, ChevronLeft } from "lucide-react";

const PAGE_SIZES = [10, 20, 50];
export const DEFAULT_PAGE_SIZE = PAGE_SIZES[0];

export function Pagination({ page, pageCount, pageSize, total, onPageChange, onPageSizeChange }) {
  // הכול נכנס בעמוד הקטן ביותר — אין מה לדפדף.
  if (total === 0 || (onPageSizeChange && total <= PAGE_SIZES[0])) return null;
  const pages = buildPages(page, pageCount);

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-[14px] text-muted-foreground">
        {/* בלי onPageSizeChange — גודל עמוד קבוע (למשל בארכיון ההרצאות): מוצג רק הסה״כ. */}
        {onPageSizeChange && (
        <>
        <span>בעמוד:</span>
        <div className="flex gap-1">
          {PAGE_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => onPageSizeChange(s)}
              className={`rounded-lg px-2.5 py-1 text-[14px] font-semibold transition-colors ${
                pageSize === s
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        </>
        )}
        <span className={onPageSizeChange ? "mr-2" : ""}>{onPageSizeChange ? "· " : ""}{total} סה״כ</span>
      </div>

      <div className="flex items-center gap-1">
        <NavBtn disabled={page <= 1} onClick={() => onPageChange(page - 1)} ariaLabel="הקודם">
          <ChevronRight className="h-4 w-4" />
        </NavBtn>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`e${i}`} className="px-2 text-[14px] text-muted-foreground">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPageChange(p)}
              aria-label={`עמוד ${p}`}
              aria-current={p === page ? "page" : undefined}
              className={`h-9 min-w-[36px] rounded-lg px-2 text-[14px] font-semibold transition-colors ${
                p === page
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {p}
            </button>
          )
        )}
        <NavBtn disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} ariaLabel="הבא">
          <ChevronLeft className="h-4 w-4" />
        </NavBtn>
      </div>
    </div>
  );
}

function NavBtn({ disabled, onClick, ariaLabel, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}

// בונה רצף עמודים עם אליפסיס למספרים גדולים.
function buildPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) out.push("…");
  for (let p = start; p <= end; p++) out.push(p);
  if (end < total - 1) out.push("…");
  out.push(total);
  return out;
}

export default Pagination;