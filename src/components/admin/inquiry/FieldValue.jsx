import { FORMATS } from "@/lib/inquiry";

const fmtDate = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// הצגת ערך שמור כטקסט קריא — בלי קווי קלט, בלי תחושת טופס.
export default function FieldValue({ field, value }) {
  const text = String(value ?? "").trim();
  if (!text) return <span className="text-[14px] text-muted-foreground/60">—</span>;

  if (field.type === "choice") {
    const label = (field.options || FORMATS).find((o) => o.value === text)?.label || text;
    return <span className="text-[14.5px] font-medium text-foreground">{label}</span>;
  }
  if (field.type === "date") {
    return <span className="text-[14.5px] font-medium tabular-nums text-foreground">{fmtDate(text)}</span>;
  }
  if (field.type === "number") {
    return <span className="text-[14.5px] font-semibold tabular-nums text-foreground">₪{text}</span>;
  }
  return (
    <span
      className={`block text-[14.5px] leading-relaxed text-foreground ${field.ltr ? "text-right" : ""}`}
      dir={field.ltr ? "ltr" : undefined}
    >
      {text}
    </span>
  );
}