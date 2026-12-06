import { optionsOf } from "@/lib/enum-labels";

const REASONS = optionsOf("loss_reason");

// בחירת סיבת ביטול — חובה לפני אישור הביטול.
export default function CancelReasonSelect({ value, onChange }) {
  return (
    <fieldset className="text-right">
      <legend className="mb-2 text-[14px] font-semibold text-foreground">
        סיבת הביטול <span className="text-destructive">*</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {REASONS.map((r) => {
          const on = value === r.value;
          return (
            <button
              key={r.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(r.value)}
              className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                on ? "border-destructive bg-destructive text-destructive-foreground" : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}