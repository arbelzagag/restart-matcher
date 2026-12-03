import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { MAX_LECTURERS } from "@/lib/contact-form-defaults";

// בחירה מדורגת של עד 3 מרצים: שדה שנפתח לרשימה עם חיפוש ותיבות סימון.
export default function LecturerMultiSelect({ id, value = [], lecturers, onChange, invalid }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const full = value.length >= MAX_LECTURERS;
  const nameOf = (lid) => lecturers.find((l) => l.id === lid)?.name || "";
  const shown = lecturers.filter((l) => l.name.includes(q.trim()));
  const toggle = (lid) => onChange(value.includes(lid) ? value.filter((x) => x !== lid) : full ? value : [...value, lid]);

  return (
    <div className={`overflow-hidden rounded-xl border bg-card transition-colors ${invalid ? "border-destructive" : open ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
      <button id={id} type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right">
        <span className={`text-[16px] ${value.length ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
          {value.length ? `נבחרו ${value.length} מתוך ${MAX_LECTURERS}` : "בחירת מרצים (עד 3)"}
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pb-3">
          {value.map((lid, i) => (
            <span key={lid} className="inline-flex items-center gap-1.5 rounded-full bg-accent py-1 pe-1.5 ps-3 text-[14px] font-semibold text-accent-foreground">
              <span className="text-[12px] opacity-70">{i + 1}.</span> {nameOf(lid)}
              <button type="button" aria-label={`הסרת ${nameOf(lid)}`} onClick={() => toggle(lid)} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-primary/15">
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
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש מרצה לפי שם" className="w-full rounded-lg border border-border bg-background py-2.5 pe-3 ps-10 text-[16px] focus:border-primary focus:outline-none" />
            </div>
            <ul className="max-h-64 overflow-y-auto px-2 pb-2">
              {shown.map((l) => {
                const on = value.includes(l.id);
                const locked = full && !on;
                return (
                  <li key={l.id}>
                    <button type="button" disabled={locked} onClick={() => toggle(l.id)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right text-[15px] transition-colors ${on ? "bg-accent/60 font-semibold" : "hover:bg-muted"} ${locked ? "cursor-not-allowed opacity-40" : ""}`}>
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                        {on && <Check className="h-3.5 w-3.5" />}
                      </span>
                      {l.name}
                    </button>
                  </li>
                );
              })}
              {shown.length === 0 && <li className="px-3 py-4 text-center text-[14px] text-muted-foreground">לא נמצא מרצה בשם הזה</li>}
            </ul>
            <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5">
              <span className="text-[13px] text-muted-foreground">{full ? "הגעתם למקסימום — אפשר להסיר בחירה" : `אפשר לבחור עוד ${MAX_LECTURERS - value.length}`}</span>
              <div className="flex gap-1">
                <button type="button" onClick={() => { onChange([]); setOpen(false); }} className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-muted-foreground hover:bg-card">אין העדפה</button>
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary-hover">סיום</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}