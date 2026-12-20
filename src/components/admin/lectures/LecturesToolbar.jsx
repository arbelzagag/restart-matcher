import { CalendarDays, List, Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_FILTERS } from "@/lib/lectures";
import { cn } from "@/lib/utils";

const ALL = "all";
const VIEWS = [
  { key: "list", label: "רשימה", icon: List },
  { key: "calendar", label: "יומן", icon: CalendarDays },
];

// כותרת המסך וסרגל אחד לשתי התצוגות: חיפוש, מצב (הכל · מתוכננות · התקיימו) ומרצה חלים גם על הרשימה וגם על היומן.
// המתג רשימה / יומן מחליף רק את אופן ההצגה — המסננים נשמרים במעבר ביניהן.
// totals — כל ההרצאות במערכת (לכותרת); counts — המונים על מסנן המצב לפי החיפוש והמרצה הנוכחיים.
export default function LecturesToolbar({ totals, counts, status, setStatus, lecturers, lecturer, setLecturer, query, setQuery, view, setView, onClear }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight text-foreground">לוח הרצאות</h1>
          <p className="text-[12.5px] leading-snug text-muted-foreground">
            {totals.planned} מתוכננות · {totals.held} התקיימו
          </p>
        </div>
        <div role="group" aria-label="אופן התצוגה" className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-card p-0.5">
          {VIEWS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                view === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-auto">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש לקוח, נושא, מרצה או מיקום"
            aria-label="חיפוש הרצאות"
            className="h-9 w-full rounded-lg border border-border bg-card ps-9 pe-3 text-[13.5px] outline-none focus:border-primary sm:w-64"
          />
        </div>
        <div role="group" aria-label="מצב ההרצאה" className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-0.5">
          {STATUS_FILTERS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatus(key)}
              aria-pressed={status === key}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                status === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
              <span className={cn("text-[12px] tabular-nums", status === key ? "opacity-90" : "text-foreground")}>{counts[key]}</span>
            </button>
          ))}
        </div>
        {/* רק מרצים שיש להם הרצאות — רשימה קצרה ורלוונטית. */}
        <Select value={lecturer || ALL} onValueChange={(v) => setLecturer(v === ALL ? "" : v)} dir="rtl">
          <SelectTrigger
            aria-label="סינון לפי מרצה"
            className={cn("h-9 w-[170px] rounded-lg bg-card text-[13px] font-semibold", lecturer ? "border-primary text-primary" : "border-border text-foreground")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL} className="text-[13px]">כל המרצים</SelectItem>
            {lecturers.map((l) => (
              <SelectItem key={l.id} value={l.id} className="text-[13px]">
                {l.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> ניקוי סינון
          </button>
        )}
      </div>
    </div>
  );
}
