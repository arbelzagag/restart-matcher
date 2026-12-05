import { isFilled } from "@/lib/inquiry";
import ChecklistRow from "./ChecklistRow";
import FieldInput from "./FieldInput";

// קבוצת פרטים (לקוח / הרצאה / עסקה) — כותרת עדינה, שורות מופרדות בקווים דקים.
// שדות החובה של מסלול הקליטה מוצגים וניתנים לעריכה, אבל אינם נספרים במונה.
export default function ChecklistGroup({ group, form, confirmed, set, toggle, errors, skip, excluded = [], extra, compact }) {
  const fields = group.fields.filter((f) => !skip?.includes(f.key));
  const items = fields.filter((f) => !excluded.includes(f.key) && !f.optional);
  const done = items.filter((f) => confirmed.includes(f.key) && isFilled(form, f.key)).length;
  return (
    <section>
      <div className="flex items-baseline justify-between pb-1">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{group.title}</h2>
        {items.length > 0 && <span className="text-[12px] font-semibold text-muted-foreground/80">{done}/{items.length}</span>}
      </div>
      <div className="divide-y divide-border/70 border-y border-border/70">
        {fields.map((f) => (
          <ChecklistRow
            key={f.key}
            field={f}
            has={isFilled(form, f.key)}
            confirmed={confirmed.includes(f.key)}
            onToggle={() => toggle(f.key)}
            error={errors[f.key]}
            fixed={excluded.includes(f.key)}
            compact={compact}
          >
            <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} invalid={!!errors[f.key]} />
            {extra?.[f.key]}
          </ChecklistRow>
        ))}
      </div>
    </section>
  );
}