// טבלת שורות אחידה: כרטיס לבן אחד, כל השורה לחיצה, ושורות טעינה באותו גובה — כדי ששום דבר לא יזוז כשהנתונים מגיעים.
// cols — מחלקות העמודות (grid-cols-...), זהות לכותרת ולשורות. template — במקומן, רוחבי עמודות מחושבים (lib/table-columns.js).
import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ChevronLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const CARD = "overflow-hidden rounded-xl border border-border bg-card";
const GRID = "grid items-center gap-x-4 px-4 md:px-5";
const HEIGHT = { sm: "min-h-[52px] py-2", lg: "min-h-[68px] py-2.5" };

// head — טקסט, או { label, sort, first, className }: עמודה עם sort ממיינת בלחיצה (ראו lib/table-sort.js).
export function Rows({ label, cols, template, head, sort, onSort, children }) {
  return (
    <div role="table" aria-label={label} className={CARD}>
      <div role="row" style={template ? { gridTemplateColumns: template } : undefined} className={cn(GRID, cols, "h-9 text-[12.5px] text-muted-foreground max-md:sr-only")}>
        {head.map((h, i) => <Head key={i} col={typeof h === "string" ? { label: h } : h} sort={sort} onSort={onSort} />)}
      </div>
      {children}
    </div>
  );
}

function Head({ col, sort, onSort }) {
  const on = !!col.sort && sort?.key === col.sort;
  const Arrow = sort?.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <span role="columnheader" aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : undefined} className={cn("min-w-0", col.className)}>
      {!col.label ? <span className="sr-only">פתיחה</span> : !col.sort ? col.label : (
        <button type="button" onClick={() => onSort(col)} title={`מיון לפי ${col.label}`} className={cn("inline-flex h-8 items-center gap-1 whitespace-nowrap rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40", on && "font-semibold text-foreground")}>
          {col.label}
          {on && <Arrow className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />}
        </button>
      )}
    </span>
  );
}

export function Row({ cols, template, size = "sm", children }) {
  return (
    <div role="row" style={template ? { gridTemplateColumns: template } : undefined} className={cn(GRID, cols, HEIGHT[size], "group/row relative border-t border-border/70 text-[14px] transition-colors hover:bg-accent/50 max-md:[&:nth-child(2)]:border-t-0")}>
      {children}
      <span role="cell" className="justify-self-end"><ChevronLeft className="h-4 w-4 text-muted-foreground/70" aria-hidden="true" /></span>
    </div>
  );
}

export const Cell = ({ className, children }) => <div role="cell" className={cn("min-w-0", className)}>{children}</div>;

// הפרט המשני, מתחת לעיקר. ריק — לא תופס מקום.
export const Sub = ({ className, children }) => (children ? <span className={cn("block truncate text-[12.5px] text-muted-foreground", className)}>{children}</span> : null);

// הקישור של השורה: יושב על השם, ואזור הלחיצה שלו מכסה את כל השורה. קישור או כפתור נוסף בשורה מקבל ABOVE_ROW.
export const ABOVE_ROW = "relative z-10";
export function RowLink({ className, children, ...link }) {
  return (
    <Link {...link} className={cn("block truncate font-semibold text-foreground after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary/50", className)}>
      {children}
    </Link>
  );
}

// שורות טעינה. avatar — עיגול תמונה; sub — שורת משנה; tail — כמה פריטים קצרים בצד שמאל.
export function RowsSkeleton({ rows = 6, size = "sm", avatar = false, sub = size === "lg", tail = 2, head = true, className }) {
  return (
    <div role="status" className={cn(CARD, className)}>
      <span className="sr-only">טוען…</span>
      {head && <div className="h-9 max-md:hidden" />}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden="true" className={cn("flex items-center gap-4 border-t border-border/70 px-4 first-of-type:border-t-0 md:px-5", HEIGHT[size])}>
          {avatar && <Skeleton className="h-11 w-11 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={cn("h-3", ["w-32", "w-40", "w-28"][i % 3])} />
            {sub && <Skeleton className="h-2.5 w-3/5 max-w-[280px]" />}
          </div>
          {Array.from({ length: tail }, (_, k) => <Skeleton key={k} className={cn("h-2.5 w-16", k > 0 && "max-md:hidden")} />)}
        </div>
      ))}
    </div>
  );
}

// טעינה של טקסט בתוך חלון או כרטיס קיים.
export function LinesSkeleton({ lines = 4, className }) {
  return (
    <div role="status" className={cn("space-y-3.5", className)}>
      <span className="sr-only">טוען…</span>
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} className={cn("h-3", ["w-3/4", "w-1/2", "w-2/3"][i % 3])} />)}
    </div>
  );
}

// טעינה של כרטיס פרטים: כותרת קצרה ושורות.
export function CardSkeleton({ lines = 3, className }) {
  return (
    <div role="status" className={cn("rounded-xl border border-border bg-card p-5", className)}>
      <span className="sr-only">טוען…</span>
      <Skeleton className="h-4 w-36" />
      <div className="mt-5 space-y-3.5">
        {Array.from({ length: lines }, (_, i) => <Skeleton key={i} className={cn("h-3", ["w-3/4", "w-1/2", "w-2/3"][i % 3])} />)}
      </div>
    </div>
  );
}
