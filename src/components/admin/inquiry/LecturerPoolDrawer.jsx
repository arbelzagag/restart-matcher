import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import LecturerPickRow from "./LecturerPickRow";

// מאגר המרצים — סגור כברירת מחדל, נפתח רק כשצריך.
export default function LecturerPoolDrawer({ pool, selected, toggle, inviteOf }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim();
    return pool.filter((l) => !t || l.name?.includes(t) || (l.topics || []).some((x) => x.includes(t))).slice(0, 40);
  }, [pool, q]);
  return (
    <Collapsible>
      <CollapsibleTrigger className="group flex w-full items-center justify-between py-3 text-[14px] font-semibold text-primary transition-opacity hover:opacity-75">
        <span>בחירה ממאגר המרצים ({pool.length})</span>
        <ChevronDown className="h-4 w-4 transition-transform duration-300 group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up overflow-hidden">
        <div className="relative mb-1 mt-1">
          <Search className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש לפי שם או נושא"
            className="w-full border-0 border-b border-border bg-transparent py-2 pr-6 text-[15px] placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none focus-visible:outline-none"
          />
        </div>
        <div className="max-h-[360px] divide-y divide-border/60 overflow-y-auto">
          {list.map((l) => (
            <LecturerPickRow key={l.id} lecturer={l} selected={selected.includes(l.id)} onToggle={() => toggle(l.id)} invite={inviteOf(l.id)} />
          ))}
          {!list.length && <p className="py-4 text-[13px] text-muted-foreground">לא נמצאו מרצים</p>}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}