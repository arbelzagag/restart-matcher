import { FORMATS } from "@/lib/inquiry";
import { cn } from "@/lib/utils";
import { todayIL, LECTURE_MIN_TIME, LECTURE_MAX_TIME } from "@/lib/schedule-rules";

const LINE =
  "w-full border-0 border-b border-border bg-transparent px-0 py-1.5 text-[15px] text-foreground placeholder:text-muted-foreground/50 transition-colors focus:border-primary focus:outline-none focus-visible:outline-none";

// שדה בלי מסגרת — קו דק בלבד, כדי שהרשימה תרגיש כמו רשימה ולא כמו טופס.
// min (לא חובה) — ערך מינימלי לשדה תאריך, למשל ״מהיום והלאה״ במסך שחזור הרצאה.
export default function FieldInput({ field, value, onChange, invalid, min }) {
  if (field.type === "choice") {
    return (
      <div role="group" aria-label={field.label} className="flex gap-1.5 pt-0.5">
        {(field.options || FORMATS).map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(value === o.value ? "" : o.value)}
            className={cn(
              "h-8 rounded-lg border px-3 text-[13px] font-semibold transition-colors",
              value === o.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <textarea
        rows={2}
        aria-label={field.label}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        className={cn(LINE, "resize-none leading-relaxed", invalid && "border-destructive")}
      />
    );
  }
  return (
    <input
      type={field.type || "text"}
      aria-label={field.label}
      aria-invalid={invalid || undefined}
      min={field.type === "number" ? 0 : min ?? (field.type === "date" ? todayIL() : field.type === "time" ? LECTURE_MIN_TIME : undefined)}
      max={field.type === "time" ? LECTURE_MAX_TIME : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
      dir={field.ltr ? "ltr" : undefined}
      className={cn(LINE, field.ltr && "text-right", invalid && "border-destructive")}
    />
  );
}