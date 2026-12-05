import { useState } from "react";
import { Plus, X, Search } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MAX_VALUES } from "@/lib/contact-form-defaults";
import { textMatch } from "@/lib/text-match";
import { useQuery } from "@tanstack/react-query";
import { getContactForm } from "@/lib/contact-form-fns";

// ערכים שחשובים ללקוח: תגיות עם הסרה, והוספה מהקטלוג המשותף (עד MAX_VALUES).
export default function ClientValuesEditor({ value = [], onChange }) {
  const { data } = useQuery({ queryKey: ["contact-form-options"], queryFn: () => getContactForm(), staleTime: 5 * 60 * 1000 });
  const values = data?.values || [];
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const nameOf = (id) => values.find((v) => v.id === id)?.name || "ערך";
  const options = values.filter((v) => !value.includes(v.id) && (!q.trim() || textMatch(v.name, q.trim())));
  const full = value.length >= MAX_VALUES;
  const add = (id) => { onChange([...value, id]); setQ(""); if (value.length + 1 >= MAX_VALUES) setOpen(false); };

  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-border/70 pb-1">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-muted-foreground">ערכים שחשובים ללקוח</h2>
        <span className="text-[12px] font-semibold text-muted-foreground/80">{value.length}/{MAX_VALUES}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 py-4">
        {value.map((id) => (
          <span key={id} className="group inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-accent py-1.5 pe-2 ps-3.5 text-[14px] font-semibold text-primary">
            {nameOf(id)}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== id))} aria-label={`הסרת ${nameOf(id)}`}
              className="flex h-5 w-5 items-center justify-center rounded-full text-primary/60 transition-colors hover:bg-primary hover:text-primary-foreground">
              <X className="h-3 w-3" strokeWidth={2.5} />
            </button>
          </span>
        ))}
        {!value.length && <span className="text-[14px] text-muted-foreground">הלקוח לא בחר ערכים</span>}
        {!full && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button type="button" className="inline-flex items-center gap-1 rounded-full border border-dashed border-primary/50 px-3 py-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-accent">
                <Plus className="h-3.5 w-3.5" /> הוספת ערך
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-0" dir="rtl">
              <div className="relative border-b border-border">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש ערך" className="w-full bg-transparent py-2.5 pe-3 ps-9 text-[14px] focus:outline-none focus-visible:outline-none" />
              </div>
              <div className="max-h-60 overflow-y-auto py-1">
                {options.map((v) => (
                  <button key={v.id} type="button" onClick={() => add(v.id)} className="block w-full px-3 py-2 text-right text-[14px] text-foreground transition-colors hover:bg-accent">{v.name}</button>
                ))}
                {!options.length && <p className="px-3 py-3 text-[13px] text-muted-foreground">לא נמצא ערך כזה</p>}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </section>
  );
}