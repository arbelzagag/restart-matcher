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
          "h-8 w-auto gap-1.5 rounded-full border-0 bg-transparent px-3 text-[13px] font-medium shadow-none hover:bg-board-ink/5",
          value !== "all" ? "text-primary" : "text-board-muted"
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