import { useState } from "react";
import { ChevronDown, MessageCircle, FileText } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Textarea } from "@/components/ui/textarea";
import { STAGE_GUIDES } from "@/lib/stage-guides";

// תסריט לשיחה + תיעוד שיחה והערות — נשמר יחד עם הפנייה.
export default function InquiryNotes({ value, onChange, error }) {
  const script = STAGE_GUIDES["חדשה"].script;
  return (
    <div className="space-y-2.5">
      <Panel icon={MessageCircle} title="תסריט לשיחה">
        <ul className="space-y-1.5">
          {script.map((line, i) => (
            <li key={i} className="flex gap-2 text-[14px] leading-relaxed text-foreground/90">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary/60" />
              {line}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel icon={FileText} title="תיעוד שיחה והערות" defaultOpen={!!value}>
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="מה הלקוח סיפר, גמישות במועד, ערכים שחשובים לו, תקציב…"
          className="min-h-[110px]"
          aria-invalid={!!error}
        />
        {error && <p className="mt-1 text-[12.5px] font-medium text-destructive">{error}</p>}
      </Panel>
    </div>
  );
}

function Panel({ icon: Icon, title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-xl border border-border bg-card">
      <CollapsibleTrigger className="flex w-full items-center justify-between px-4 py-3 text-[15px] font-bold text-foreground">
        <span className="flex items-center gap-2"><Icon className="h-4 w-4 text-primary" /> {title}</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-4 pb-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}