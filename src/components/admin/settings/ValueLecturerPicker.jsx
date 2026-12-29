import { useState } from "react";
import { Search } from "lucide-react";
import { textMatch } from "@/lib/text-match";
import { MAX_LECTURER_VALUES } from "@/lib/lecturer-values-fns";
import { lecturersText } from "./value-status";

// בחירת מרצים לערך אחד. מרצה שכבר יש לו 5 ערכים אחרים מוצג, אבל אי אפשר לסמן אותו.
// assigned: מי שמשויך כרגע (הערך הזה כבר נספר אצלו).
export default function ValueLecturerPicker({ lecturers, value, assigned = [], onChange }) {
  const [q, setQ] = useState("");
  const shown = lecturers.filter((l) => textMatch(l.name, q));
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="relative border-b border-border p-2">
        <Search className="pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="חיפוש מרצה" placeholder="חיפוש מרצה" className="h-10 w-full rounded-lg bg-background pe-3 ps-10 text-[15px] focus:outline-none" />
      </div>
      <ul className="max-h-56 overflow-y-auto p-1.5">
        {shown.map((l) => {
          const on = value.includes(l.id);
          const full = !on && !assigned.includes(l.id) && l.count >= MAX_LECTURER_VALUES;
          return (
            <li key={l.id}>
              <label className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] ${full ? "opacity-50" : "cursor-pointer hover:bg-muted"}`}>
                <input type="checkbox" checked={on} disabled={full} onChange={() => toggle(l.id)} className="h-4 w-4 accent-primary" />
                <span className="min-w-0 flex-1 truncate">{l.name}</span>
                <span className="shrink-0 text-[13px] text-muted-foreground">
                  {full ? `כבר יש ${MAX_LECTURER_VALUES} ערכים` : l.stage !== "active" ? l.stageLabel : ""}
                </span>
              </label>
            </li>
          );
        })}
        {!shown.length && <li className="px-3 py-4 text-center text-[14px] text-muted-foreground">לא נמצא מרצה בשם הזה</li>}
      </ul>
      <p className="border-t border-border bg-muted/40 px-4 py-2 text-[13px] text-muted-foreground">
        {value.length ? `סומנו ${lecturersText(value.length)}` : "לא סומן אף מרצה"}
      </p>
    </div>
  );
}
