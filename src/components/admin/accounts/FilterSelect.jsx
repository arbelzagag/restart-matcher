import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// תפריט סינון אחד: "הכול" + אפשרויות. ערך פעיל מודגש.
export default function FilterSelect({ label, value, onChange, options }) {
  const active = value !== "all";
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        dir="rtl"
        className={cn(
          "h-9 w-auto min-w-[130px] gap-2 rounded-lg text-[14px] font-medium",
          active ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card"
        )}
      >
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent dir="rtl">
        <SelectItem value="all">הכול</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}{o.count != null && <span className="mr-1.5 text-muted-foreground">{o.count}</span>}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}