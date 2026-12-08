import { cn } from "@/lib/utils";

// לשוניות מרכז המרצים — מעבר תצוגה בלבד; אינו משנה את שלב הפנייה.
export default function LecturerTabs({ tabs, value, onChange }) {
  return (
    <div
      className="inline-flex rounded-lg bg-board-match-soft/70 p-0.5 ring-1 ring-inset ring-board-match/20"
      role="tablist"
      aria-label="תצוגת מרצים"
    >
      {tabs.map((tab) => {
        const on = value === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(tab.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-bold transition-colors",
              on ? "bg-card text-board-match shadow-sm" : "text-board-match/70 hover:text-board-match"
            )}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className={cn("tabular-nums text-[11px] font-bold", on ? "text-board-match" : "text-board-match/60")}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}