import { CLOSE_GROUPS, lossOptions } from "@/lib/close-reasons";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";

// אותן סיבות כמו בחלון הביטול, כרשימה נפתחת — לטופס התיעוד הצר (״לא רלוונטי״).
export default function CancelReasonSelect({ value, onChange }) {
  return (
    <Select value={value || undefined} onValueChange={onChange} dir="rtl">
      <SelectTrigger aria-label="למה הפנייה נסגרת" className="h-9 rounded-lg bg-card text-[13.5px]">
        <SelectValue placeholder="למה הפנייה נסגרת?" />
      </SelectTrigger>
      <SelectContent dir="rtl">
        {CLOSE_GROUPS.map((g) => (
          <SelectGroup key={g.key}>
            <SelectLabel className="text-[12px] text-muted-foreground">{g.label}</SelectLabel>
            {lossOptions(g).map((r) => <SelectItem key={r.value} value={r.value} className="text-[13.5px]">{r.label}</SelectItem>)}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
