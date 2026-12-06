import { optionsOf } from "@/lib/enum-labels";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const REASONS = optionsOf("loss_reason");

// בחירת סיבת ביטול מתוך רשימה נפתחת — חובה לפני אישור הביטול.
export default function CancelReasonSelect({ value, onChange }) {
  return (
    <div className="text-right">
      <label className="mb-2 block text-[14px] font-semibold text-foreground">
        סיבת הביטול <span className="text-destructive">*</span>
      </label>
      <Select value={value || undefined} onValueChange={onChange} dir="rtl">
        <SelectTrigger className="h-11 rounded-[10px] bg-card text-[15px]">
          <SelectValue placeholder="בחירת סיבה…" />
        </SelectTrigger>
        <SelectContent dir="rtl">
          {REASONS.map((r) => (
            <SelectItem key={r.value} value={r.value} className="text-[15px]">{r.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}