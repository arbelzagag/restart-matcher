import { Check, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// ״מה המצב עכשיו?״ — בחירה אחת קטנה (״מצב: אין מענה ▾״) במקום שורת גלולות. המצב הנוכחי מסומן מראש.
export default function OutcomeChips({ options, value, onChange }) {
  const current = options.find((o) => o.key === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="מה המצב עכשיו?"
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[12px] font-medium transition-colors",
            current ? "border-border bg-card text-foreground hover:border-primary/40" : "border-dashed border-primary/40 text-primary hover:bg-accent/60"
          )}
        >
          {current ? <>מצב: {current.label}</> : "מה המצב עכשיו?"}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[180px]">
        {options.map((o) => (
          <DropdownMenuItem key={o.key} onSelect={() => onChange(o.key)} className="flex items-center gap-2 text-[13px]">
            <span className="w-3.5 shrink-0">{o.key === value && <Check className="h-3.5 w-3.5 text-primary" />}</span>
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
