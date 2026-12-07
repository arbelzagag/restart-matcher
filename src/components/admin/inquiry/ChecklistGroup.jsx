import { ChevronDown } from "lucide-react";
import { isFilled } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import ChecklistRow from "./ChecklistRow";
import FieldInput from "./FieldInput";

// קבוצת פרטים: כותרת צפופה עם מונה אישורים, וגוף דו-טורי בדסקטופ.
// variant="panel" — אותה קבוצה בתוך פאנל ההקשר (טור אחד, כותרת משנית).
export default function ChecklistGroup({
  group, form, confirmed, set, toggle, errors, skip, excluded = [], extra,
  open, onToggle, attention, variant = "card",
}) {
  const fields = group.fields.filter((f) => !skip?.includes(f.key));
  const items = fields.filter((f) => !excluded.includes(f.key) && !f.optional);
  const done = items.filter((f) => confirmed.includes(f.key) && isFilled(form, f.key)).length;
  const panel = variant === "panel";

  return (
    <section className={cn(panel ? "border-t border-border/60 first:border-t-0" : "rounded-2xl border border-border bg-card")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn("flex w-full items-center gap-2 text-right", panel ? "py-2.5" : "px-4 py-3")}
      >
        <ChevronDown
          className={cn("shrink-0 text-muted-foreground transition-transform duration-200", panel ? "h-3.5 w-3.5" : "h-4 w-4", !open && "-rotate-90")}
        />
        <h2 className={cn("font-bold text-foreground", panel ? "text-[13px]" : "text-[16px]")}>{group.title}</h2>
        {items.length > 0 && (
          <span className={cn("text-[12px] font-bold", done === items.length ? "text-primary" : "text-muted-foreground")}>
            {done}/{items.length}
          </span>
        )}
        {attention && (
          <span className="ms-auto rounded-full bg-board-match-soft px-2 py-0.5 text-[11px] font-bold text-board-match">
            דורש טיפול
          </span>
        )}
      </button>

      {open && (
        <div
          className={cn(
            "grid gap-x-6 gap-y-3",
            panel ? "pb-3.5" : "border-t border-border/60 px-4 py-3.5 sm:grid-cols-2"
          )}
        >
          {fields.map((f) => (
            <ChecklistRow
              key={f.key}
              field={f}
              has={isFilled(form, f.key)}
              confirmed={confirmed.includes(f.key)}
              onToggle={() => toggle(f.key)}
              error={errors[f.key]}
              fixed={excluded.includes(f.key)}
              required={!f.optional && !excluded.includes(f.key)}
              wide={f.type === "textarea"}
            >
              <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} invalid={!!errors[f.key]} />
              {extra?.[f.key]}
            </ChecklistRow>
          ))}
        </div>
      )}
    </section>
  );
}