import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Banknote, CalendarClock, CheckCircle2, History, Loader2, MessageSquareHeart, MessageSquarePlus, PhoneCall, Search, UserRoundPen, UserX } from "lucide-react";
import { adminAttention, adminListActivity } from "@/lib/activity-log-fns";
import { CATEGORIES, CATEGORY_KEYS, PERIODS, TAGS, countByCategory, inPeriod, matchesFilter } from "@/lib/activity-category";
import { cn } from "@/lib/utils";
import ActivityTimeline, { STYLE, TagChip } from "./ActivityTimeline";

const FAIL = "לא הצלחנו לטעון את היומן";

// עומס רגעי ב-Base44 מכשיל לפעמים טעינה אחת: עוד שני ניסיונות, בהפרש קצר, לפני שמציגים שגיאה.
async function withRetry(fn, waits = [800, 2000]) {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i >= waits.length) throw error;
      await new Promise((r) => setTimeout(r, waits[i]));
    }
  }
}
const dmy = (d) => (d ? d.split("-").reverse().join("/") : "");

// סוגי ״דורש תשומת לב״: אייקון, צבע ומה עושים.
const ATTENTION = {
  withdrawn: { icon: UserX, tone: "border-destructive/30 bg-destructive/5", iconTone: "bg-destructive/10 text-destructive", action: "לדבר עם המרצה או להחליף" },
  followup_due: { icon: PhoneCall, tone: "border-board-ops/30 bg-board-ops-soft/40", iconTone: "bg-board-ops-soft text-board-ops", action: "לחזור ללקוח" },
  no_price: { icon: Banknote, tone: "border-amber-200 bg-amber-50/60", iconTone: "bg-amber-100 text-amber-800", action: "לסגור מחיר עם הלקוח" },
  feedback_new: { icon: MessageSquareHeart, tone: "border-board-match/30 bg-board-match-soft/40", iconTone: "bg-board-match-soft text-board-match", action: "לקרוא את המשוב" },
  feedback_missing: { icon: MessageSquarePlus, tone: "border-border bg-card", iconTone: "bg-muted text-muted-foreground", action: "לשלוח טופס משוב" },
  changed_after_assign: { icon: CalendarClock, tone: "border-border bg-card", iconTone: "bg-board-sales-soft text-board-sales", action: "לעדכן את המרצה" },
  lecturer_details: { icon: UserRoundPen, tone: "border-violet-200 bg-violet-50/50", iconTone: "bg-violet-100 text-violet-700", action: "לפרופיל המרצה" },
};

// קבוצות הדחיפות, בסדר הזה: מה קודם.
const URGENCY = [
  { key: "urgent", label: "דחוף", hint: "לטפל לפני כל דבר אחר", tone: "text-destructive" },
  { key: "today", label: "לטפל היום", hint: "", tone: "text-foreground" },
  { key: "later", label: "כשיש זמן", hint: "", tone: "text-muted-foreground" },
];

function AttentionItem({ it }) {
  const s = ATTENTION[it.kind];
  const Icon = s.icon;
  const link = it.lecturerId && !it.opportunityId
    ? { to: "/lecturers/$lecturerId", params: { lecturerId: it.lecturerId } }
    : { to: "/inquiries/$id", params: { id: it.opportunityId } };
  return (
    <li className={cn("flex items-start gap-3 rounded-xl border p-3", s.tone)}>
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
      <Link {...link} className="shrink-0 self-center rounded-full bg-primary px-3 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90">
        {s.action}
      </Link>
    </li>
  );
}

// ״דורש תשומת לב״ מחולק לפי דחיפות, כדי שניר יראה מיד מה קודם.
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
    <div className="space-y-5 py-3">
      {URGENCY.map((u) => {
        const group = items.filter((it) => (it.urgency || "today") === u.key);
        if (!group.length) return null;
        return (
          <section key={u.key} aria-label={u.label}>
            <h2 className={cn("mb-2 flex items-baseline gap-2 text-[15px] font-bold", u.tone)}>
              {u.label} <span className="tabular-nums text-[13px] font-semibold text-muted-foreground">({group.length})</span>
              {u.hint && <span className="text-[12.5px] font-medium text-muted-foreground">{u.hint}</span>}
            </h2>
            <ul className="space-y-2">
              {group.map((it) => <AttentionItem key={`${it.kind}-${it.opportunityId || it.lecturerId}`} it={it} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// שורת פירוט קטנה בכרטיס הקטגוריה: מה בתוכה, לפי תגיות.
const CARD_DETAIL = {
  new_inquiry: ["form", "manual", "monday"],
  availability: ["available", "unavailable", "alt_date"],
  lecturer_profile: ["bank", "lecturer_contact"],
};

function CategoryCard({ cat, count, tags, active, onClick }) {
  const style = STYLE[cat];
  const Icon = style.icon;
  const detail = (CARD_DETAIL[cat] || []).filter((t) => tags[t]).map((t) => `${tags[t]} ${TAGS[t].label}`).join(" · ");
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex min-h-[76px] flex-col items-start gap-1 rounded-xl border p-3 text-right transition-colors",
        active ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:border-primary/40",
        !count && !active && "opacity-60")}>
      <span className="flex w-full items-center gap-2">
        <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", style.dot)}><Icon className="h-3 w-3" aria-hidden="true" /></span>
        <span className="flex-1 text-[13px] font-semibold text-foreground">{CATEGORIES[cat].label}</span>
        <span className="text-[20px] font-bold tabular-nums text-foreground">{count}</span>
      </span>
      {detail && <span className="text-[11.5px] leading-snug text-muted-foreground">{detail}</span>}
    </button>
  );
}

// היומן בתפריט: קודם מה שדורש תשומת לב של ניר, ובלשונית שנייה כל הפעולות לפי קטגוריות, עם מונים לתקופה.
export function ActivityLogPage() {
  const listLog = useServerFn(adminListActivity);
  const listAttention = useServerFn(adminAttention);
  const [tab, setTab] = useState("attention");
  const [period, setPeriod] = useState("week");
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(null);
  const [items, setItems] = useState(null);
  // כל לשונית עם שגיאה משלה: כשל ב״דורש תשומת לב״ לא מסתיר את היומן, ולהפך.
  const [failed, setFailed] = useState({ attention: false, all: false });
  // ההודעה הטכנית של התקלה, בקטן מתחת להודעה — כדי שאפשר יהיה לצלם ולאתר את הסיבה.
  const [errorDetail, setErrorDetail] = useState({ attention: "", all: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setFailed((f) => ({ ...f, attention: false }));
    withRetry(() => listAttention()).then(setItems).catch((e) => { setErrorDetail((d) => ({ ...d, attention: String(e?.message || "") })); setFailed((f) => ({ ...f, attention: true })); setItems([]); });
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (tab !== "all" || rows) return;
    setFailed((f) => ({ ...f, all: false }));
    withRetry(() => listLog({ data: { days: 30, limit: 500 } })).then(setRows).catch((e) => { setErrorDetail((d) => ({ ...d, all: String(e?.message || "") })); setFailed((f) => ({ ...f, all: true })); });
  }, [tab, attempt, rows]); // eslint-disable-line react-hooks/exhaustive-deps

  const retry = () => { if (failed.attention) setItems(null); setRows(null); setAttempt((n) => n + 1); };

  const inRange = useMemo(() => (rows ? rows.filter((r) => inPeriod(r.at, period)) : null), [rows, period]);
  const { counts, tags } = useMemo(() => countByCategory(inRange || []), [inRange]);
  const shown = useMemo(() => {
    if (!inRange) return null;
    const q = query.trim();
    return inRange.filter((r) => matchesFilter(r, { category, tag }) &&
      (!q || [r.summary, r.who, r.opportunityTitle, r.lecturerName, ...r.changes].some((t) => String(t || "").includes(q))));
  }, [inRange, category, tag, query]);
  // תגיות לסינון בתוך הקטגוריה שנבחרה — רק מה שיש לו שורות בתקופה.
  const tagOptions = useMemo(() => [...new Set((inRange || []).filter((r) => r.category === category && r.tag && !r.quiet).map((r) => r.tag))], [inRange, category]);
  const pickCategory = (c) => { setCategory(category === c ? "" : c); setTag(""); };

  const tabFailed = failed[tab];
  const loading = tab === "attention" ? items === null : shown === null;
  const urgent = items?.filter((it) => it.urgency === "urgent").length || 0;

  return (
    <div className="mx-auto max-w-[960px] px-5 py-8">
      <h1 className="flex items-center gap-2 text-[26px] font-bold text-foreground">
        <History className="h-6 w-6 text-primary" aria-hidden="true" /> יומן פעילות
      </h1>
      <p className="mt-1 text-[14px] text-muted-foreground">מה דורש טיפול עכשיו, ומה קרה במערכת לפי קטגוריות.</p>

      <div role="tablist" className="mt-5 flex gap-1 border-b border-border">
        {[["attention", "דורש תשומת לב", items?.length], ["all", "כל הפעולות"]].map(([key, label, count]) => (
          <button key={key} role="tab" type="button" aria-selected={tab === key} onClick={() => setTab(key)}
            className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 pb-2 text-[14.5px] font-bold",
              tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {key === "attention" && <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            {label}
            {count > 0 && <span className={cn("rounded-full px-1.5 text-[11.5px] font-bold tabular-nums", urgent ? "bg-destructive text-white" : "bg-amber-500 text-white")}>{count}</span>}
          </button>
        ))}
      </div>

      {tab === "all" && !tabFailed && rows && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex gap-1 rounded-full border border-border bg-card p-1" role="group" aria-label="תקופה">
              {PERIODS.map((p) => (
                <button key={p.key} type="button" onClick={() => setPeriod(p.key)} aria-pressed={period === p.key}
                  className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", period === p.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {p.label}
                </button>
              ))}
            </div>
            <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
              <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש: לקוח, מרצה, פעולה" className="w-full bg-transparent text-[14px] focus:outline-none" />
            </label>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {CATEGORY_KEYS.map((c) => (
              <CategoryCard key={c} cat={c} count={counts[c] || 0} tags={tags} active={category === c} onClick={() => pickCategory(c)} />
            ))}
          </div>
          {category && tagOptions.length > 1 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[12.5px] font-semibold text-muted-foreground">הצגה:</span>
              <button type="button" onClick={() => setTag("")} aria-pressed={!tag}
                className={cn("rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset", !tag ? "bg-primary text-primary-foreground ring-primary" : "text-muted-foreground ring-border")}>הכל</button>
              {tagOptions.map((t) => (
                <button key={t} type="button" onClick={() => setTag(tag === t ? "" : t)} aria-pressed={tag === t}
                  className={cn("rounded-full", tag === t && "ring-2 ring-primary ring-offset-1")}>
                  <TagChip tag={t} />
                </button>
              ))}
            </div>
          )}
          {rows.length >= 500 && <p className="mt-2 text-[12px] text-muted-foreground">מוצגות 500 הפעולות האחרונות</p>}
        </>
      )}

      <section className={cn("mt-4", tab === "all" && "rounded-xl border border-border bg-card px-4")}>
        {tabFailed ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-[14px] font-medium text-destructive">{FAIL}</p>
            {errorDetail[tab] && <p dir="auto" className="max-w-[520px] break-words text-[11.5px] text-muted-foreground">{errorDetail[tab].slice(0, 240)}</p>}
            <button type="button" onClick={retry} className="rounded-full border border-border bg-card px-4 py-1.5 text-[13px] font-semibold text-foreground hover:border-primary/40">נסו שוב</button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /><span className="mr-2 text-sm">טוען…</span></div>
        ) : tab === "attention" ? (
          <AttentionList items={items} />
        ) : (
          <ActivityTimeline rows={shown} showInquiry empty={query || category ? "לא נמצאו פעולות שמתאימות לסינון" : "אין פעולות בתקופה הזו"} />
        )}
      </section>
    </div>
  );
}

export default ActivityLogPage;
