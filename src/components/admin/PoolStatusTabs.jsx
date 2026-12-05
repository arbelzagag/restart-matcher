import { LECTURER_STAGES } from "@/lib/lecturer-enums";

// לשוניות סטטוס — הסינון הנפוץ ביותר, זמין בלחיצה אחת.
export default function PoolStatusTabs({ value, onChange, counts }) {
  const tabs = [{ value: "", label: "הכל" }, ...LECTURER_STAGES];
  return (
    <div role="tablist" aria-label="סטטוס מרצה" className="inline-flex rounded-full border border-border bg-card p-1">
      {tabs.map((t) => {
        const on = value === t.value;
        return (
          <button
            key={t.value || "all"}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.value)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors ${
              on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"
            }`}
          >
            {t.label}
            <span className={on ? "opacity-80" : "opacity-60"}>{counts[t.value || "all"] || 0}</span>
          </button>
        );
      })}
    </div>
  );
}