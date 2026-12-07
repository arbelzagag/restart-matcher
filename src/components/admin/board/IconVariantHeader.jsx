import { ChevronDown } from "lucide-react";

// כותרת קטגוריה להדגמה — אותו תוכן ואותם צבעים; רק גודל האייקון ואופן שילובו משתנים.
export default function IconVariantHeader({ group, variant, count }) {
  const Icon = group.icon;
  const { tone } = group;

  return (
    <div
      className={`relative flex h-[84px] items-center justify-center overflow-hidden rounded-xl border border-board-line bg-gradient-to-b px-3 ${tone.grad} to-card`}
    >
      {variant === "current" && (
        <div className="flex flex-col items-center gap-1">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full ${tone.chip}`}>
            <Icon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <Title group={group} count={count} />
        </div>
      )}

      {variant === "beside" && (
        <div className="flex items-center justify-center gap-3">
          <Icon className={`h-10 w-10 shrink-0 ${tone.name}`} strokeWidth={1.5} />
          <Title group={group} count={count} />
        </div>
      )}

      {variant === "watermark" && (
        <>
          <Icon
            className={`pointer-events-none absolute start-[-18px] top-1/2 h-[108px] w-[108px] -translate-y-1/2 ${tone.name} opacity-[0.08]`}
            strokeWidth={1.2}
          />
          <Title group={group} count={count} className="relative" />
        </>
      )}

      {variant === "badge" && (
        <div className="flex items-center justify-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.bar} text-white shadow-[0_2px_6px_rgba(18,54,59,0.18)]`}
          >
            <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
          </span>
          <Title group={group} count={count} />
        </div>
      )}

      {variant === "inline" && (
        <div className="flex items-center justify-center gap-2">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current ${tone.name}`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <Title group={group} count={count} />
        </div>
      )}

      <ChevronDown className="absolute end-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-board-muted" />
    </div>
  );
}

function Title({ group, count, className = "" }) {
  return (
    <div className={`flex flex-col ${className}`}>
      <span className={`text-[17px] font-bold leading-tight tracking-tight ${group.tone.name}`}>{group.title}</span>
      <span className="text-[11.5px] text-board-muted">
        <span className="font-bold text-board-ink">{count}</span> פעילות
      </span>
    </div>
  );
}