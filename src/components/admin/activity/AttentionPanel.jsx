import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronDown } from "lucide-react";
import { groupAttention } from "@/lib/attention-groups";
import { cn } from "@/lib/utils";

// ״דורש תשומת לב״ קומפקטי: פס סיכום עם שלושה מונים, קבוצה לכל סוג, שורה אחת לכל פריט.
// דחוף ולהיום פתוחים, ״כשיש זמן״ סגור. צבע אחד חד לכל רמה, בלי רקעים צבעוניים.

const TONE = {
  urgent: { pill: "bg-red-600 text-white", stripe: "border-r-red-600", head: "text-red-700", count: "bg-red-600 text-white" },
  today: { pill: "bg-orange-500 text-white", stripe: "border-r-orange-500", head: "text-orange-700", count: "bg-orange-500 text-white" },
  later: { pill: "bg-slate-200 text-slate-700", stripe: "border-r-slate-300", head: "text-slate-600", count: "bg-slate-200 text-slate-700" },
};

// החלק שחוזר על כותרת הקבוצה מיותר בשורה.
const shortText = (t = "") => t.replace(/^מעקב מול הלקוח (באיחור|להיום): /, "");
const dmy = (d) => (d ? d.split("-").reverse().join("/") : "");
const linkOf = (it) => (it.lecturerId && !it.opportunityId
  ? { to: "/lecturers/$lecturerId", params: { lecturerId: it.lecturerId } }
  : { to: "/inquiries/$id", params: { id: it.opportunityId } });

function Row({ it, level, action }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={cn("border-b border-border/70 border-r-4 bg-card last:border-b-0", TONE[level].stripe)}>
      <div className="flex items-center gap-3 px-3 py-1.5">
        {/* שורה אחת: שם, תאריך, ומה לעשות — כותרת הקבוצה כבר אומרת מה הסוג. */}
        <p className="flex min-w-0 flex-1 items-baseline gap-2 text-[13.5px]">
          <span className="shrink-0 font-bold text-foreground">{it.title}</span>
          {it.date && <bdi className="shrink-0 text-[12px] tabular-nums text-muted-foreground">{dmy(it.date)}{it.time ? ` · ${it.time}` : ""}</bdi>}
          {it.copies?.length > 1 && (
            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[11px] font-semibold text-amber-800" title="כנראה פנייה כפולה במערכת">
              {it.copies.length} פניות זהות
            </span>
          )}
          <span className="min-w-0 truncate text-[12.5px] text-muted-foreground" title={it.text}>{shortText(it.text)}</span>
        </p>
        {it.note && (
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="פרטים"
            className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
          </button>
        )}
        <Link {...linkOf(it)} className="shrink-0 rounded-full bg-primary px-3 py-1 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90">
          {action}
        </Link>
      </div>
      {open && <p className="mx-3 mb-2 rounded-md bg-muted/60 px-2 py-1 text-[12.5px] text-foreground">{it.note}</p>}
    </li>
  );
}

function Group({ group, level }) {
  const [open, setOpen] = useState(level.open);
  const [all, setAll] = useState(false);
  const shown = all ? group.items : group.items.slice(0, level.preview);
  const more = group.items.length - shown.length;
  return (
    <section className="overflow-hidden rounded-lg border border-border">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center gap-2 bg-muted/40 px-3 py-2 text-right hover:bg-muted/70">
        <span className={cn("min-w-[26px] rounded-full px-1.5 text-center text-[12px] font-bold tabular-nums", TONE[level.key].count)}>{group.items.length}</span>
        <span className="flex-1 text-[14px] font-bold text-foreground">{group.label}</span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <ul>
          {shown.map((it) => <Row key={`${it.kind}-${it.opportunityId || it.lecturerId}`} it={it} level={level.key} action={group.action} />)}
          {more > 0 && (
            <li>
              <button type="button" onClick={() => setAll(true)} className="w-full px-3 py-1.5 text-right text-[12.5px] font-semibold text-primary hover:bg-muted/50">
                עוד {more}
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

export default function AttentionPanel({ items }) {
  const levels = useMemo(() => groupAttention(items), [items]);
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <CheckCircle2 className="h-8 w-8 text-board-match" aria-hidden="true" />
        <p className="text-[15px] font-semibold text-foreground">הכל מטופל</p>
        <p className="text-[13px] text-muted-foreground">אין כרגע משהו שדורש תשומת לב</p>
      </div>
    );
  }
  const jump = (key) => document.getElementById(`attention-${key}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  return (
    <div className="py-3">
      <div className="sticky top-0 z-[2] -mx-1 mb-4 flex gap-2 bg-background/95 px-1 py-2 backdrop-blur">
        {levels.map((l) => (
          <button key={l.key} type="button" onClick={() => jump(l.key)} disabled={!l.count}
            className={cn("flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-[14px] font-bold",
              l.count ? TONE[l.key].pill : "border border-border bg-card text-muted-foreground")}>
            {l.label} {l.count ? <span className="text-[20px] tabular-nums leading-none">{l.count}</span> : <span className="text-[13px] font-semibold">אין ✓</span>}
          </button>
        ))}
      </div>
      <div className="space-y-5">
        {levels.filter((l) => l.count).map((l) => (
          <section key={l.key} id={`attention-${l.key}`} aria-label={l.label} className="scroll-mt-20">
            <h2 className={cn("mb-2 text-[15px] font-bold", TONE[l.key].head)}>{l.label}</h2>
            <div className="space-y-2">
              {l.groups.map((g) => <Group key={g.key} group={g} level={l} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
