// בחירת סיבה אחת מתוך רשימה, ככפתורים קטנים.
export default function ReasonChips({ reasons, value, onChange, size = "md" }) {
  const h = size === "sm" ? "h-8 px-3 text-[13px]" : "h-9 px-3.5 text-[14px]";
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {reasons.map((r) => (
        <button
          key={r.key}
          type="button"
          role="radio"
          aria-checked={value === r.key}
          onClick={() => onChange(value === r.key ? "" : r.key)}
          className={`inline-flex items-center rounded-full border font-semibold transition-colors ${h} ${value === r.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
