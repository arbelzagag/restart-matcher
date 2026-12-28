import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { FILTERS } from "@/lib/board-filters";

// סרגל המסננים התפעוליים — לכל מסנן מונה והסבר קצר על התנאים הקיימים שלו.
export default function BoardFilterChips({ counts, filter, setFilter }) {
  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-0.5">
        {FILTERS.map(({ key, label, icon: Icon, tip }) => (
          <Tooltip key={key}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors ${
                  filter === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                {/* ״דורשות טיפול״ — הדבר הראשון שצריך לראות: המספר שלו מודגש. */}
                <span className={`tabular-nums ${key === "mine" && counts[key] > 0 && filter !== key ? "rounded-full bg-board-ink px-1.5 text-[12px] leading-[18px] text-card" : filter === key ? "text-[12px]" : "text-[12px] text-foreground"}`}>{counts[key]}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" dir="rtl" className="max-w-[280px] text-right text-[12.5px] leading-relaxed">
              {tip}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}