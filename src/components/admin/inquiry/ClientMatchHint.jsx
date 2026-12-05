import { cn } from "@/lib/utils";

// לקוח קיים במערכת — בחירה בלחיצה, אחרת ייווצר לקוח חדש.
export default function ClientMatchHint({ matches, selectedId, onSelect }) {
  if (!matches.length) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className="text-[12px] text-muted-foreground">לקוח קיים?</span>
      {matches.map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => onSelect(selectedId === a.id ? null : a.id)}
          className={cn(
            "rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors",
            selectedId === a.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:border-primary/50"
          )}
        >
          {a.account_name}
        </button>
      ))}
    </div>
  );
}