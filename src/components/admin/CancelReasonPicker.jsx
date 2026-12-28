import { useId } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CLOSE_GROUPS, CLOSE_NOTE_MAX, lossOptions } from "@/lib/close-reasons";

// למה הפנייה נסגרת: כל הסיבות גלויות, מחולקות לקבוצות (close-reasons.js), והערה חופשית. סיבה — חובה.
export default function CancelReasonPicker({ value, onChange, note, onNote }) {
  const id = useId();
  const [client, ...rest] = CLOSE_GROUPS;
  const group = (g) => (
    <div key={g.key} role="group" aria-labelledby={`${id}-${g.key}`}>
      <p id={`${id}-${g.key}`} className="mb-1 text-[13px] font-semibold text-muted-foreground">{g.label}</p>
      {lossOptions(g).map((r) => (
        <label key={r.value} className="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-[14.5px] text-foreground hover:bg-accent">
          <RadioGroupItem value={r.value} className="shrink-0" />
          {r.label}
        </label>
      ))}
    </div>
  );
  return (
    <div className="space-y-4 text-right">
      <RadioGroup dir="rtl" value={value} onValueChange={onChange} aria-label="למה הפנייה נסגרת" className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {group(client)}
        <div className="space-y-4">{rest.map(group)}</div>
      </RadioGroup>
      <label className="block">
        <span className="mb-1 block text-[13px] font-semibold text-muted-foreground">הערה (לא חובה)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => onNote(e.target.value)}
          maxLength={CLOSE_NOTE_MAX}
          placeholder="מה חשוב לזכור אם הלקוח יחזור?"
          className="h-10 w-full rounded-[10px] border border-border bg-card px-3 text-[14.5px] outline-none placeholder:text-muted-foreground focus:border-primary"
        />
      </label>
    </div>
  );
}
