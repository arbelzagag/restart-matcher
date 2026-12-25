import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

// בחירה אחת מרשימה, בעיצוב של שאר הרשימות הנפתחות בטופס (מרצים, ערכים) — במקום הרשימה המובנית של הדפדפן.
// בשדה רשות, לחיצה על האפשרות שנבחרה מבטלת את הבחירה.
export default function SelectDropdown({ id, value, options = [], onChange, invalid, required, placeholder = "בחירה…", aria }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  // סגירה בלחיצה מחוץ לשדה או ב-Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const pick = (o) => { onChange(o === value && !required ? "" : o); setOpen(false); };

  return (
    <div ref={box} className={`overflow-hidden rounded-xl border bg-card transition-colors ${invalid ? "border-destructive" : open ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
      <button id={id} type="button" {...aria} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right">
        <span className={`text-[16px] ${value ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{value || placeholder}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: "easeOut" }} className="border-t border-border">
            <ul role="listbox" aria-labelledby={id} className="max-h-64 overflow-y-auto p-2">
              {options.map((o) => {
                const on = o === value;
                return (
                  <li key={o} role="option" aria-selected={on}>
                    <button type="button" onClick={() => pick(o)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right text-[15px] transition-colors ${on ? "bg-accent/60 font-semibold" : "hover:bg-muted"}`}>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                        {on && <Check className="h-3.5 w-3.5" />}
                      </span>
                      {o}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
