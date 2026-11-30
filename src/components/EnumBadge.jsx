import { labelOf, noteOf } from "@/lib/enum-labels";
import { TYPE_STYLES } from "@/components/StatusBadge";

const POSITIVE = ["approved", "assigned", "completed", "paid", "available", "sent", "delivered", "opened"];
const WARNING = ["pending", "coordinating", "awaiting_assignment", "in_review", "proposal", "closing", "invoiced", "availability_received"];
const URGENT = ["did_not_happen", "cancelled", "not_held", "failed", "unavailable"];

const toneOf = (value) =>
  POSITIVE.includes(value) ? "positive" : WARNING.includes(value) ? "warning" : URGENT.includes(value) ? "urgent" : "neutral";

// תג ערך מרשימה סגורה: מציג את התווית העברית; במסכי ניהול business_note מופיע כטקסט עזרה.
export default function EnumBadge({ enumName, value, variant, size = "md", showNote = false }) {
  const label = labelOf(enumName, value, variant);
  if (!label) return <span className="text-muted-foreground">—</span>;
  const style = TYPE_STYLES[toneOf(value)];
  const note = showNote ? noteOf(enumName, value) : "";
  return (
    <span
      title={note || undefined}
      className={`inline-flex items-center rounded-full font-semibold whitespace-nowrap ${size === "sm" ? "px-2.5" : "px-3"}`}
      style={{
        height: size === "sm" ? 22 : 24,
        fontSize: size === "sm" ? "13px" : "14px",
        color: `hsl(${style.fg})`,
        background: `hsl(${style.bg})`,
      }}
    >
      {label}
    </span>
  );
}