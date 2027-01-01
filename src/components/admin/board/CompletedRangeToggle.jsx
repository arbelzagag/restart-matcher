import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const RANGES = [30, 60, 90, 0]; // 0 = הכל

// טווח הימים של ״הרצאות שהתקיימו״ — תפריט קטן ליד הכמות. ברירת המחדל 30 יום.
export default function CompletedRangeToggle({ value, onChange }) {
  return (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))} dir="rtl">
      <SelectTrigger aria-label="טווח ימים להרצאות שהתקיימו" className="h-7 w-auto shrink-0 gap-1 rounded-md border-0 bg-transparent px-1.5 text-[12.5px] text-board-muted shadow-none hover:bg-secondary">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {RANGES.map((d) => <SelectItem key={d} value={String(d)} className="text-[13px]">{d ? `${d} ימים` : "הכל"}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}