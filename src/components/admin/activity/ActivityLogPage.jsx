import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Banknote, CalendarClock, CheckCircle2, History, Loader2, MessageSquareHeart, MessageSquarePlus, PhoneCall, Search, UserX } from "lucide-react";
import { adminAttention, adminListActivity } from "@/lib/activity-log-fns";
import { FILTERS, matchesFilter } from "@/lib/activity-category";
import { cn } from "@/lib/utils";
import ActivityTimeline from "./ActivityTimeline";

const FAIL = "לא הצלחנו לטעון את היומן. נסו לרענן את העמוד";
const dmy = (d) => (d ? d.split("-").reverse().join("/") : "");

// סוגי ״דורש תשומת לב״: אייקון, צבע ומה עושים.
const ATTENTION = {
  withdrawn: { icon: UserX, tone: "border-destructive/30 bg-destructive/5", iconTone: "bg-destructive/10 text-destructive", action: "לדבר עם המרצה או להחליף" },
  followup_due: { icon: PhoneCall, tone: "border-board-ops/30 bg-board-ops-soft/40", iconTone: "bg-board-ops-soft text-board-ops", action: "לחזור ללקוח" },
  no_price: { icon: Banknote, tone: "border-amber-200 bg-amber-50/60", iconTone: "bg-amber-100 text-amber-800", action: "לסגור מחיר עם הלקוח" },
  feedback_new: { icon: MessageSquareHeart, tone: "border-board-match/30 bg-board-match-soft/40", iconTone: "bg-board-match-soft text-board-match", action: "לקרוא את המשוב" },
  feedback_missing: { icon: MessageSquarePlus, tone: "border-border bg-card", iconTone: "bg-muted text-muted-foreground", action: "לשלוח טופס משוב" },
  changed_after_assign: { icon: CalendarClock, tone: "border-border bg-card", iconTone: "bg-board-sales-soft text-board-sales", action: "לעדכן את המרצה" },
};

function AttentionList({ items }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <CheckCircle2 className="h-8 w-8 text-board-match" aria-hidden="true" />
        <p className="text-[15px] font-semibold text-foreground">הכל מטופל</p>
        <p className="text-[13px] text-muted-foreground">אין כרגע משהו שדורש תשומת לב</p>
      </div>
    );
  }
  return (
    <ul className="space-y-2 py-3">
      {items.map((it) => {
        const s = ATTENTION[it.kind];
        const Icon = s.icon;
        return (
          <li key={`${it.kind}-${it.opportunityId}`} className={cn("flex items-start gap-3 rounded-xl border p-3", s.tone)}>
            <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", s.iconTone)}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14.5px] font-bold text-foreground">
                {it.title}
                {it.date && <span className="mr-2 text-[12.5px] font-medium text-muted-foreground"><bdi className="tabular-nums">{dmy(it.date)}{it.time ? ` · ${it.time}` : ""}</bdi></span>}
              </p>
              <p className="mt-0.5 text-[13.5px] text-foreground">{it.text}</p>
              {it.note && <p className="mt-1 rounded-md bg-background/70 px-2 py-1 text-[12.5px] text-muted-foreground">{it.note}</p>}
            </div>
            <Link to="/inquiries/$id" params={{ id: it.opportunityId }}
              className="shrink-0 self-center rounded-full bg-primary px-3 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90">
              {s.action}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// היומן בתפריט: קודם מה שדורש תשומת לב של ניר, ובלשונית שנייה כל הפעולות עם סינון.
export function ActivityLogPage() {
  const listLog = useServerFn(adminListActivity);
  const listAttention = useServerFn(adminAttention);
  const [tab, setTab] = useState("attention");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(null);
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    listAttention().then(setItems).catch(() => { setFailed(true); setItems([]); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab !== "all" || rows) return;
    listLog({ data: { limit: 300 } }).then(setRows).catch(() => { setFailed(true); setRows([]); });
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    if (!rows) return null;
    const q = query.trim();
    return rows.filter((r) => matchesFilter(r, filter) &&
      (!q || [r.summary, r.who, r.opportunityTitle, ...r.changes].some((t) => String(t || "").includes(q))));
  }, [rows, filter, query]);

  const loading = tab === "attention" ? items === null : shown === null;

  return (
    <div className="mx-auto max-w-[900px] px-5 py-8">
      <h1 className="flex items-center gap-2 text-[26px] font-bold text-foreground">
        <History className="h-6 w-6 text-primary" aria-hidden="true" /> יומן פעילות
      </h1>
      <p className="mt-1 text-[14px] text-muted-foreground">מה דורש טיפול עכשיו, ומה קרה בכל הפניות.</p>

      <div role="tablist" className="mt-5 flex gap-1 border-b border-border">
        {[["attention", "דורש תשומת לב", items?.length], ["all", "כל הפעולות"]].map(([key, label, count]) => (
          <button key={key} role="tab" type="button" aria-selected={tab === key} onClick={() => setTab(key)}
            className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 pb-2 text-[14.5px] font-bold",
              tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {key === "attention" && <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            {label}
            {count > 0 && <span className="rounded-full bg-destructive px-1.5 text-[11.5px] font-bold text-white tabular-nums">{count}</span>}
          </button>
        ))}
      </div>

      {tab === "all" && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
            {FILTERS.map((f) => (
              <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
                className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", filter === f.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                {f.label}
              </button>
            ))}
          </div>
          <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
            <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש: לקוח, מרצה, פעולה" className="w-full bg-transparent text-[14px] focus:outline-none" />
          </label>
        </div>
      )}

      <section className={cn("mt-4", tab === "all" && "rounded-xl border border-border bg-card px-4")}>
        {failed ? (
          <p role="alert" className="py-8 text-center text-[14px] font-medium text-destructive">{FAIL}</p>
        ) : loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /><span className="mr-2 text-sm">טוען…</span></div>
        ) : tab === "attention" ? (
          <AttentionList items={items} />
        ) : (
          <ActivityTimeline rows={shown} showInquiry empty={query || filter ? "לא נמצאו פעולות שמתאימות לסינון" : "עוד אין פעולות ביומן"} />
        )}
      </section>
    </div>
  );
}

export default ActivityLogPage;
