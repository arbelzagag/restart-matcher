import { useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { textMatch } from "@/lib/text-match";

// קבוצה מקופלת בפאנל הסינון — כותרת עם סיכום הבחירה, ובפתיחה רשימת סימון עם מספר מרצים לכל אפשרות.
export default function FilterOptionGroup({ def, selected, counts, onToggle }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const opts = def.options.filter((o) => counts[o.value] > 0 || selected.includes(o.value));
  if (!opts.length) return null;
  const shown = q.trim() ? opts.filter((o) => textMatch(o.label, q.trim())) : opts;
  const labels = selected.map((v) => def.options.find((o) => o.value === v)?.label || v);

  return (
    <section className="border-b border-border last:border-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 py-4 text-right">
        <span className="flex-1">
          <span className="block text-[15px] font-bold text-foreground">{def.label}</span>
          <span className={`block truncate text-[13px] ${labels.length ? "font-semibold text-primary" : "text-muted-foreground"}`}>
            {labels.length ? labels.join(", ") : "הכל"}
          </span>
        </span>
        {labels.length > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[12px] font-bold text-primary-foreground">{labels.length}</span>
        )}
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="pb-4">
          {opts.length > 8 && (
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`חיפוש ${def.label}…`}
                className="h-9 w-full rounded-lg border border-border bg-card pl-3 pr-9 text-[14px] outline-none focus:border-primary" />
            </div>
          )}
          <ul className="max-h-64 overflow-y-auto">
            {shown.map((o) => {
              const on = selected.includes(o.value);
              return (
                <li key={o.value}>
                  <button type="button" role="checkbox" aria-checked={on} onClick={() => onToggle(o.value)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-right text-[14px] hover:bg-accent">
                    <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border ${on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card"}`}>
                      {on && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className={`flex-1 ${on ? "font-semibold text-foreground" : "text-foreground"}`}>{o.label}</span>
                    <span className="text-[12px] tabular-nums text-muted-foreground">{counts[o.value] || 0}</span>
                  </button>
                </li>
              );
            })}
            {!shown.length && <li className="px-2 py-2 text-[13px] text-muted-foreground">לא נמצאו תוצאות</li>}
          </ul>
        </div>
      )}
    </section>
  );
}