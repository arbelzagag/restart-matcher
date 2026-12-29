import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Block, BLOCKS, BLOCK_ORDER, BlockTitle } from "./lecturer-blocks";
import LecturerThumb from "./LecturerThumb";
import ResponseRow from "./ResponseRow";

// בלוק לכל מצב תשובה, כולם פתוחים. כל בקשה פעילה מופיעה פעם אחת. הצעת מועד אחר אינה אישור למועד המקורי.
// ״לא זמינים״ — שורה אחת מקופלת עם פרצופים; לחיצה פותחת את השורות עם כל הפעולות.
export default function LecturerResponses({ rows, preferred, ...rowProps }) {
  const [showNo, setShowNo] = useState(false);
  const row = (r) => (
    <ResponseRow key={r.invite.id} lecturer={r.lecturer} invite={r.invite} group={r.group} valid={r.valid} rank={r.rank} preferred={preferred.has(r.lecturer.id)} {...rowProps} />
  );
  return (
    <div className="space-y-2.5">
      {BLOCK_ORDER.map((key) => {
        const items = rows.filter((r) => r.group === key);
        if (!items.length) return null;
        if (key !== "declined") return <Block key={key} kind={key} count={items.length}>{items.map(row)}</Block>;
        const b = BLOCKS.declined;
        return (
          <section key={key} aria-label={b.title} className="rounded-[14px] border border-border/70 bg-card" style={{ borderInlineStart: `3px solid ${b.solid}` }}>
            <button type="button" aria-expanded={showNo} onClick={() => setShowNo((v) => !v)} className={cn("flex w-full items-center gap-2 px-4 py-2 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary", showNo ? "rounded-t-[12px]" : "rounded-[12px]")} style={{ background: b.bg }}>
              <BlockTitle kind="declined" count={items.length} />
              {!showNo && (
                <>
                  <span className="ms-2 flex shrink-0" aria-hidden="true">
                    {items.slice(0, 4).map((r) => <span key={r.invite.id} className="-ms-1.5"><LecturerThumb lecturer={r.lecturer} size="face" /></span>)}
                  </span>
                  <span className="min-w-0 truncate text-[12.5px] text-muted-foreground">{items.map((r) => r.lecturer.name).join(", ")}</span>
                </>
              )}
              <ChevronDown aria-hidden="true" className={cn("ms-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform", showNo && "rotate-180")} />
            </button>
            {showNo && <div className="divide-y divide-border/60">{items.map(row)}</div>}
          </section>
        );
      })}
    </div>
  );
}
