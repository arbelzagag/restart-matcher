import { LECTURER_STAGES } from "@/lib/lecturer-enums";
import { getStageColor } from "@/components/lecturer/StageBadge";

// לשוניות סטטוס — כל לשונית בצבע הסטטוס האמיתי (כמו התווית בכרטיס), "הכל" בצבע המותג.
export default function PoolStatusTabs({ value, onChange, counts }) {
  const tabs = [{ value: "", label: "הכל" }, ...LECTURER_STAGES];
  return (
    <div role="tablist" aria-label="סטטוס מרצה" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 [scrollbar-width:none]">
      {tabs.map((t) => {
        const on = value === t.value;
        const c = t.value ? getStageColor(t.value) : null;
        const style = !on
          ? undefined
          : c
          ? { background: c.bg, color: c.color, boxShadow: `inset 0 0 0 1.5px ${c.ring}` }
          : { background: "hsl(var(--primary))", color: "hsl(var(--primary-foreground))" };
        return (
          <button
            key={t.value || "all"}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.value)}
            style={style}
            className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors ${on ? "" : "text-muted-foreground hover:bg-accent"}`}
          >
            {c && <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />}
            {t.label}
            <span className={on ? "opacity-80" : "opacity-60"}>{counts[t.value || "all"] || 0}</span>
          </button>
        );
      })}
    </div>
  );
}