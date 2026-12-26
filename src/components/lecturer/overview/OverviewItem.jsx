import { topicLine } from "@/lib/topic-label";

import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "מועד פתוח");

// שורת תקציר אחת — ארגון (כותרת), נושא ומועד; לחיצה עוברת לעמוד הרלוונטי.
export default function OverviewItem({ to, search, topic, org, date, time, tag }) {
  return (
    <Link to={to} search={search} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/70">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-foreground">{org || "הרצאה"}</p>
        <p className="truncate text-[13px] text-muted-foreground">{[topicLine(topic), `${fmt(date)}${time ? ` · ${time}` : ""}`].join(" · ")}</p>
      </div>
      {tag && <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">{tag}</span>}
      <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
    </Link>
  );
}