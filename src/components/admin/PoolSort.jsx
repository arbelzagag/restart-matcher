import { ArrowUpDown } from "lucide-react";
import { SORTS } from "@/lib/lecturer-pool-filters";

// מיון הרשימה.
export default function PoolSort({ value, onChange }) {
  return (
    <label className="relative flex w-full items-center sm:inline-flex sm:w-auto">
      <ArrowUpDown className="pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground" />
      <select
        aria-label="מיון"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full cursor-pointer sm:w-auto rounded-[10px] border border-border bg-card pl-3 pr-9 text-[14px] font-semibold text-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
    </label>
  );
}