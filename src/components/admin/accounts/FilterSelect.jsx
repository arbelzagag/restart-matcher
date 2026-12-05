import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// תפריט סינון אחד: "הכול" + אפשרויות עם ספירה. modal={false} — הדף לא ננעל ולא זז בפתיחה.
export default function FilterSelect({ label, value, onChange, options }) {
  const active = value !== "all";
  const current = options.find((o) => o.value === value)?.label || "הכול";
  return (
    <DropdownMenu modal={false} dir="rtl">
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[14px] font-medium transition-colors",
            active ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card hover:bg-accent/50"
          )}
        >
          <span className="text-muted-foreground">{label}:</span>
          <span className="max-w-[160px] truncate">{current}</span>
          <ChevronDown className="h-4 w-4 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 overflow-y-auto">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          <DropdownMenuRadioItem value="all">הכול</DropdownMenuRadioItem>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} className="gap-3">
              <span className="flex-1">{o.label}</span>
              <span className="text-[12px] text-muted-foreground">{o.count}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}