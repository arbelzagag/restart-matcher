import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, History, Loader2 } from "lucide-react";
import { adminListActivity } from "@/lib/activity-log-fns";
import { CATEGORIES, CATEGORY_KEYS } from "@/lib/activity-category";
import { categoryCounts, compactInquiryLog, whenLabel } from "@/lib/inquiry-log";
import { cn } from "@/lib/utils";
import { STYLE, TagChip } from "./ActivityTimeline";

const PREVIEW = 8;

// שורה אחת לכל פעולה: אייקון קטן, מה קרה, מי ומתי. לחיצה פותחת את הפירוט (לפני ← אחרי).
function Row({ row }) {
  const [open, setOpen] = useState(false);
  const style = STYLE[row.category] || STYLE.details;
  const Icon = style.icon;
  const detail = row.changes.length > 1 || (row.changes.length === 1 && !row.summary.includes(row.changes[0].split(": ").slice(1).join(": ")));
  return (
    <li className="border-b border-border/60 last:border-b-0">
      <button type="button" onClick={() => detail && setOpen((v) => !v)} aria-expanded={detail ? open : undefined}
        className={cn("flex w-full items-center gap-2.5 px-1 py-2 text-right", detail ? "hover:bg-muted/40" : "cursor-default")}>
        <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", style.dot)} title={CATEGORIES[row.category]?.label}>
          <Icon className="h-3 w-3" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-foreground">
          {row.tag && <TagChip tag={row.tag} className="ml-1.5 align-[1px]" />}
          {row.summary}
        </span>
        <span className="shrink-0 text-[12px] text-muted-foreground">
          {row.who} · <bdi className="tabular-nums">{whenLabel(row.at)}</bdi>
        </span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180", !detail && "invisible")} aria-hidden="true" />
      </button>
      {open && (
        <ul className="mb-2 mr-9 space-y-0.5 rounded-lg bg-muted/50 px-3 py-2 text-[12.5px] text-foreground">
          {row.changes.map((c) => <li key={c}>{c}</li>)}
        </ul>
      )}
    </li>
  );
}

// מה קרה בפנייה: סינון לפי קטגוריה, 8 הפעולות האחרונות, ועוד בלחיצה. פתוח כברירת מחדל ומתרענן כשהפנייה משתנה.
export default function InquiryActivityLog({ opportunityId, version }) {
  const list = useServerFn(adminListActivity);
  const [open, setOpen] = useState(true);
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [category, setCategory] = useState("");
  const [all, setAll] = useState(false);

  useEffect(() => {
    if (!open) return;
    list({ data: { opportunityId: String(opportunityId), limit: 100 } })
      .then((r) => { setFailed(false); setRows(r); })
      .catch(() => { setFailed(true); setRows([]); });
  }, [open, opportunityId, version]); // eslint-disable-line react-hooks/exhaustive-deps

  const compact = useMemo(() => (rows ? compactInquiryLog(rows) : []), [rows]);
  const counts = useMemo(() => categoryCounts(compact), [compact]);
  const filtered = category ? compact.filter((r) => r.category === category) : compact;
  const shown = all ? filtered : filtered.slice(0, PREVIEW);
  const chips = CATEGORY_KEYS.filter((k) => counts[k]);

  return (
    <section className="rounded-xl border border-border bg-card">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-right">
        <History className="h-4 w-4 text-primary" aria-hidden="true" />
        <span className="flex-1 text-[15px] font-bold text-foreground">
          מה קרה בפנייה
          {rows && compact.length > 0 && <span className="mr-2 text-[12.5px] font-semibold text-muted-foreground tabular-nums">{compact.length} פעולות</span>}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-2 pt-2">
          {failed ? (
            <p role="alert" className="py-6 text-center text-[14px] font-medium text-destructive">לא הצלחנו לטעון את היומן. נסו לרענן את העמוד</p>
          ) : rows === null ? (
            <div className="flex items-center justify-center py-6 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /></div>
          ) : compact.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">עוד אין פעולות ביומן לפנייה הזו</p>
          ) : (
            <>
              {chips.length > 1 && (
                <div className="mb-1 flex flex-wrap gap-1.5" role="group" aria-label="סינון לפי סוג">
                  {[["", "הכל", compact.length], ...chips.map((k) => [k, CATEGORIES[k].label, counts[k]])].map(([key, label, n]) => (
                    <button key={key || "all"} type="button" onClick={() => { setCategory(key); setAll(false); }} aria-pressed={category === key}
                      className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset",
                        category === key ? "bg-primary text-primary-foreground ring-primary" : "text-muted-foreground ring-border hover:text-foreground")}>
                      {label} <span className="tabular-nums opacity-80">{n}</span>
                    </button>
                  ))}
                </div>
              )}
              <ul>{shown.map((r) => <Row key={r.id} row={r} />)}</ul>
              {filtered.length > shown.length && (
                <button type="button" onClick={() => setAll(true)} className="mt-1 w-full rounded-md py-1.5 text-[12.5px] font-semibold text-primary hover:bg-muted/50">
                  הצגת כל ההיסטוריה ({filtered.length})
                </button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
