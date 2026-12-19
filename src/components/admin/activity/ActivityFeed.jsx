import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, ChevronDown, GraduationCap, Globe, UserCog } from "lucide-react";
import { fmtDateTime } from "@/lib/treatment-history";
import { cn } from "@/lib/utils";

const KIND_STYLE = {
  admin: { icon: UserCog, chip: "bg-primary/10 text-primary" },
  lecturer: { icon: GraduationCap, chip: "bg-board-match-soft text-board-match" },
  system: { icon: Bot, chip: "bg-muted text-muted-foreground" },
  public_form: { icon: Globe, chip: "bg-board-sales-soft text-board-sales" },
};

// רשומה ביומן: מתי, מה קרה, מי ביצע — ופירוט השדות שהשתנו בלחיצה.
function ActivityRow({ row, showInquiry }) {
  const [open, setOpen] = useState(false);
  const style = KIND_STYLE[row.kind] || KIND_STYLE.system;
  const Icon = style.icon;
  const more = row.changes.length > 0;
  return (
    <li className="border-b border-border/70 py-2.5 last:border-b-0">
      <div className="flex items-start gap-3">
        <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", style.chip)} title={row.kindLabel}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug text-foreground">{row.summary}</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            <bdi className="tabular-nums">{fmtDateTime(row.at)}</bdi> · {row.who}
            {showInquiry && row.opportunityId && (
              <>
                {" · "}
                <Link to="/inquiries/$id" params={{ id: row.opportunityId }} className="font-semibold text-primary hover:underline">
                  {row.opportunityTitle || "פנייה"}
                </Link>
              </>
            )}
          </p>
          {more && (
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-muted-foreground hover:text-foreground">
              {open ? "הסתרת הפירוט" : `מה השתנה (${row.changes.length})`}
              <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} aria-hidden="true" />
            </button>
          )}
          {open && (
            <ul className="mt-1.5 space-y-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12.5px] text-foreground">
              {row.changes.map((c) => <li key={c}>{c}</li>)}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}

export default function ActivityFeed({ rows, showInquiry = false, empty = "עוד אין פעולות ביומן" }) {
  if (!rows?.length) return <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>;
  return <ul>{rows.map((r) => <ActivityRow key={r.id} row={r} showInquiry={showInquiry} />)}</ul>;
}
