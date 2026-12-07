import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { textMatch } from "@/lib/text-match";

// שדה שנפתח לרשימה עם חיפוש ותיבות סימון, עם מגבלת בחירה. items: [{ id, name }].
// exclusive: אפשרות שבחירתה מחליפה את כל השאר (ולהפך) — מוצגת בראש הרשימה.
export default function MultiSelectDropdown({ id, value = [], items, onChange, invalid, max, placeholder, searchPlaceholder, emptyText, clearLabel, numbered, exclusive, aria }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const isExclusive = !!exclusive && value.includes(exclusive.id);
  const full = value.length >= max || isExclusive;
  const nameOf = (iid) => (iid === exclusive?.id ? exclusive.name : items.find((x) => x.id === iid)?.name || "");
  const shown = items.filter((x) => textMatch(x.name, q));
  const toggle = (iid) => {
    if (iid === exclusive?.id) return onChange(isExclusive ? [] : [iid]);
    const base = value.filter((x) => x !== exclusive?.id);
    onChange(base.includes(iid) ? base.filter((x) => x !== iid) : base.length >= max ? base : [...base, iid]);
  };

  return (
    <div className={`overflow-hidden rounded-xl border bg-card transition-colors ${invalid ? "border-destructive" : open ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
      <button id={id} type="button" {...aria} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right">
        <span className={`text-[16px] ${value.length ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
          {isExclusive ? exclusive.name : value.length ? `נבחרו ${value.length} מתוך ${max}` : placeholder}
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {value.length > 0 && !isExclusive && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {value.map((iid, i) => (
            <span key={iid} className="inline-flex items-center gap-1.5 rounded-full bg-accent py-1 pe-1.5 ps-3 text-[14px] font-semibold text-accent-foreground">
              {numbered && <span className="text-[12px] opacity-70">{i + 1}</span>} {nameOf(iid)}
              <button type="button" aria-label={`הסרת ${nameOf(iid)}`} onClick={() => toggle(iid)} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-primary/15">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="border-t border-border">
            <div className="relative p-3">
              <Search className="pointer-events-none absolute right-6 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} className="w-full rounded-lg border border-border bg-background py-2.5 pe-3 ps-10 text-[16px] focus:border-primary focus:outline-none" />
            </div>
            <ul className="max-h-64 overflow-y-auto px-2 pb-2">
              {exclusive && (
                <li className="mb-1 border-b border-border pb-1">
                  <button type="button" onClick={() => toggle(exclusive.id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right text-[15px] font-semibold text-primary transition-colors ${isExclusive ? "bg-accent/60" : "hover:bg-muted"}`}>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${isExclusive ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                      {isExclusive && <Check className="h-3.5 w-3.5" />}
                    </span>
                    {exclusive.name}
                  </button>
                </li>
              )}
              {shown.map((x) => {
                const on = value.includes(x.id);
                const locked = full && !on && !isExclusive;
                return (
                  <li key={x.id}>
                    <button type="button" disabled={locked} onClick={() => toggle(x.id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right text-[15px] transition-colors ${on ? "bg-accent/60 font-semibold" : "hover:bg-muted"} ${locked ? "cursor-not-allowed opacity-40" : ""}`}>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                        {on && <Check className="h-3.5 w-3.5" />}
                      </span>
                      {x.name}
                    </button>
                  </li>
                );
              })}
              {shown.length === 0 && <li className="px-3 py-4 text-center text-[14px] text-muted-foreground">{emptyText}</li>}
            </ul>
            <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5">
              <span className="text-[13px] text-muted-foreground">{isExclusive ? "נבחר מרצה יחד איתכם" : full ? "הגעתם למקסימום — אפשר להסיר בחירה" : `אפשר לבחור עוד ${max - value.length}`}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => { onChange([]); setOpen(false); }} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-muted-foreground hover:bg-card">{clearLabel}</button>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary-hover">סיום</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}