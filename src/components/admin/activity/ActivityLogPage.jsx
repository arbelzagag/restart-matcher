import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, History, Loader2, Search } from "lucide-react";
import { adminAttention, adminListActivity } from "@/lib/activity-log-fns";
import { CATEGORIES, CATEGORY_KEYS, PERIODS, TAGS, countByCategory, inPeriod, matchesFilter } from "@/lib/activity-category";
import { cn } from "@/lib/utils";
import ActivityTimeline, { STYLE, TagChip } from "./ActivityTimeline";
import AttentionPanel from "./AttentionPanel";
import { groupAttention } from "@/lib/attention-groups";

const FAIL = "לא הצלחנו לטעון את היומן";
const PAGE = 100;
const DAYS = { today: 1, week: 7, month: 30 };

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

  // היומן נטען בחלקים קטנים: התקופה שנבחרה, 100 פעולות בכל פעם, ו״טעני עוד״ לישנות יותר.
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadSeq = useRef(0);
  const fail = (e) => { setErrorDetail((d) => ({ ...d, all: String(e?.message || "") })); setFailed((f) => ({ ...f, all: true })); };

  useEffect(() => {
    if (tab !== "all") return;
    const seq = ++loadSeq.current;
    setRows(null);
    setFailed((f) => ({ ...f, all: false }));
    withRetry(() => listLog({ data: { days: DAYS[period], limit: PAGE } }))
      .then((r) => { if (seq !== loadSeq.current) return; setRows(r); setHasMore(r.length === PAGE); })
      .catch((e) => { if (seq === loadSeq.current) fail(e); });
  }, [tab, period, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = () => {
    const seq = loadSeq.current;
    setLoadingMore(true);
    withRetry(() => listLog({ data: { days: DAYS[period], limit: PAGE, before: rows.at(-1).at } }))
      .then((r) => { if (seq !== loadSeq.current) return; setRows((prev) => [...prev, ...r]); setHasMore(r.length === PAGE); })
      .catch(fail)
      .finally(() => setLoadingMore(false));
  };

  const retry = () => { if (failed.attention) setItems(null); setAttempt((n) => n + 1); };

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
  // המונים בלשונית — אחרי איחוד פניות זהות, כמו ברשימה עצמה.
  const levels = useMemo(() => (items ? groupAttention(items) : []), [items]);
  const urgent = levels.find((l) => l.key === "urgent")?.count || 0;
  const attentionCount = levels.reduce((n, l) => n + l.count, 0);

  return (
    <div className="mx-auto max-w-[960px] px-5 py-8">
      <h1 className="flex items-center gap-2 text-[26px] font-bold text-foreground">
        <History className="h-6 w-6 text-primary" aria-hidden="true" /> יומן פעילות
      </h1>
      <p className="mt-1 text-[14px] text-muted-foreground">מה דורש טיפול עכשיו, ומה קרה במערכת לפי קטגוריות.</p>

      <div role="tablist" className="mt-5 flex gap-1 border-b border-border">
        {[["attention", "דורש תשומת לב", attentionCount], ["all", "כל הפעולות"]].map(([key, label, count]) => (
          <button key={key} role="tab" type="button" aria-selected={tab === key} onClick={() => setTab(key)}
            className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 pb-2 text-[14.5px] font-bold",
              tab === key ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {key === "attention" && <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            {label}
            {count > 0 && <span className={cn("rounded-full px-1.5 text-[11.5px] font-bold tabular-nums", urgent ? "bg-destructive text-white" : "bg-amber-500 text-white")}>{count}</span>}
          </button>
        ))}
      </div>

      {tab === "all" && !tabFailed && (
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
          <AttentionPanel items={items} />
        ) : (
          <>
            <ActivityTimeline rows={shown} showInquiry empty={query || category ? "לא נמצאו פעולות שמתאימות לסינון" : "אין פעולות בתקופה הזו"} />
            {hasMore && (
              <div className="border-t border-border py-3 text-center">
                <button type="button" onClick={loadMore} disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-[13px] font-semibold text-foreground hover:border-primary/40 disabled:opacity-60">
                  {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />} טעני עוד
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default ActivityLogPage;
