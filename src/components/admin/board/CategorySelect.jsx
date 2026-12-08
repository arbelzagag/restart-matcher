import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES } from "@/lib/board-filters";
import { cn } from "@/lib/utils";

// מסנן קטגוריה אחד לכל הלוח: כל הקטגוריות · מכירה ובירור · התאמה ושיבוץ · תפעול וביצוע.
export default function CategorySelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange} dir="rtl">
      <SelectTrigger
        aria-label="סינון לפי קטגוריה"
        className={cn(
          "h-9 w-[150px] rounded-lg bg-card text-[13px] font-semibold",
          value !== "all" ? "border-primary text-primary" : "border-border text-foreground"
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CATEGORIES.map((c) => (
          <SelectItem key={c.key} value={c.key} className="text-[13px]">
            {c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}