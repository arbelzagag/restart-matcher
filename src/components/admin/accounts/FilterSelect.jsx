import { ChevronDown, X } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// מסנן אחד בבחירה מרובה (או). modal={false} — הדף לא ננעל ולא זז בפתיחה. X מנקה רק את המסנן הזה.
export default function FilterSelect({ label, value, onChange, options }) {
  const active = value.length > 0;
  const current = !active ? "הכול" : value.length === 1 ? options.find((o) => o.value === value[0])?.label : `${value.length} נבחרו`;
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className={cn("inline-flex h-9 items-center rounded-lg border text-[14px] font-medium transition-colors", active ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card")}>
      <DropdownMenu modal={false} dir="rtl">
        <DropdownMenuTrigger asChild>
          <button className="inline-flex h-full items-center gap-2 rounded-lg px-3 hover:bg-accent/50">
            <span className="text-muted-foreground">{label}:</span>
            <span className="max-w-[160px] truncate">{current}</span>
            <ChevronDown className="h-4 w-4 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
          {options.map((o) => (
            <DropdownMenuCheckboxItem key={o.value} checked={value.includes(o.value)} onCheckedChange={() => toggle(o.value)} onSelect={(e) => e.preventDefault()} className="gap-3">
              <span className="flex-1">{o.label}</span>
              <span className="text-[12px] text-muted-foreground">{o.count}</span>
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {active && (
        <button onClick={() => onChange([])} aria-label={`ניקוי ${label}`} title={`ניקוי ${label}`} className="ml-1 flex h-6 w-6 items-center justify-center rounded-md hover:bg-primary/10">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}