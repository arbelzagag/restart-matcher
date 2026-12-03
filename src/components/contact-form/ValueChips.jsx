import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { MAX_VALUES } from "@/lib/contact-form-defaults";

const PREVIEW = 12;

// בחירת ערכים ונושאים מתוך מה שהמרצים מעבירים — תגיות לחיצות, עד 5.
export default function ValueChips({ id, value = [], values, onChange, invalid }) {
  const [all, setAll] = useState(false);
  const full = value.length >= MAX_VALUES;
  // ערכים שנבחרו תמיד נשארים גלויים, גם כשהרשימה מקוצרת.
  const shown = all ? values : values.filter((v, i) => i < PREVIEW || value.includes(v.id));
  const toggle = (vid) => onChange(value.includes(vid) ? value.filter((x) => x !== vid) : full ? value : [...value, vid]);

  return (
    <div id={id} role="group" className={`rounded-xl border bg-card p-3 ${invalid ? "border-destructive" : "border-border"}`}>
      <div className="flex flex-wrap gap-2">
        {shown.map((v) => {
          const on = value.includes(v.id);
          const locked = full && !on;
          return (
            <button key={v.id} type="button" aria-pressed={on} disabled={locked} onClick={() => toggle(v.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[14px] font-semibold transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary/50 hover:bg-accent"} ${locked ? "cursor-not-allowed opacity-40" : ""}`}>
              {on && <Check className="h-3.5 w-3.5" />}
              {v.name}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
        <span className="text-[13px] text-muted-foreground">
          {value.length ? `נבחרו ${value.length} מתוך ${MAX_VALUES}` : `אפשר לבחור עד ${MAX_VALUES}`}
        </span>
        {values.length > PREVIEW && (
          <button type="button" onClick={() => setAll((a) => !a)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
            {all ? "הצגת פחות" : `עוד ${values.length - PREVIEW} ערכים`}
            <ChevronDown className={`h-4 w-4 transition-transform ${all ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
    </div>
  );
}