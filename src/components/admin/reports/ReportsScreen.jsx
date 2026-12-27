import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loader2, RefreshCw, Download, Printer, Pencil, Check, Plus, AlertTriangle, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { adminLoadReportData } from "@/lib/report-fns";
import {
  buildReport, periodFromPreset, customPeriod, shiftPeriod, drillRows, toCsv, todayOf,
  formatDays, formatHours, formatMoney,
} from "@/lib/reports";
import { CARDS, BUILT_IN_VIEWS, DEFAULT_PREFS, readReportPrefs, writeReportPrefs, sanitizeView, moveCard } from "@/lib/report-prefs";
import PeriodPicker from "./PeriodPicker";
import FilterBar from "./FilterBar";
import DrillSheet from "./DrillSheet";
import { KpiCard, Section, TrendChart, BarList, LecturersTable } from "./ReportCards";
import TopicTab, { TABS } from "./TopicTabs";

// הנתונים נטענים מחדש בכל כניסה למסך, בחזרה ללשונית ובכל 5 דקות — כך המספרים תמיד לפי המצב בפועל.
const REFRESH_MS = 5 * 60_000;

const KPI_HELP = {
  held: "הרצאות שסומנו ״התקיימה״, לפי תאריך ההרצאה.",
  newInquiries: "פניות שנפתחו בתקופה, מכל המקורות.",
  closeRate: "מתוך הפניות שהוכרעו בתקופה: כמה אושרו, לעומת כמה לא יצאו לפועל.",
  timeToAssign: "הזמן הממוצע מפתיחת הפנייה ועד שהיא אושרה, לפניות שאושרו בתקופה.",
  planned: "הרצאות משובצות שמועדן בתקופה ועוד לא הגיע.",
  revenue: "סכום המחיר שסוכם, להרצאות בתשלום שהתקיימו.",
  rating: "ממוצע הדירוג במשובים שהלקוחות מילאו על הרצאות שהתקיימו.",
  cancelled: "הרצאות שבוטלו או לא התקיימו, לפי תאריך ההרצאה.",
  openPayments: "הרצאות שהתקיימו והלקוח עוד לא שילם עליהן.",
};

function kpiValue(id, m) {
  const v = m[id].value;
  if (v === null || v === undefined) return "—";
  if (id === "closeRate") return `${v}%`;
  if (id === "timeToAssign") return formatDays(v);
  if (id === "revenue") return formatMoney(v);
  return v.toLocaleString("he-IL");
}

function deltaText(id, m, compare) {
  const d = m[id].delta;
  if (!d || !compare) return "";
  const vs = compare.mode === "last_year" ? "מאשתקד" : "מהתקופה הקודמת";
  if (d.diff === 0) return `כמו ${compare.mode === "last_year" ? "אשתקד" : "בתקופה הקודמת"}`;
  const up = d.diff > 0;
  if (id === "timeToAssign") return `${up ? "▲" : "▼"} ${formatHours(Math.abs(d.diff) * 24)} ${up ? "לאט יותר" : "מהר יותר"}`;
  if (id === "closeRate") return `${up ? "▲" : "▼"} ${Math.abs(d.diff)} נקודות ${vs}`;
  if (id === "revenue") return `${up ? "▲" : "▼"} ${formatMoney(Math.abs(d.diff))} ${up ? "יותר" : "פחות"} ${vs}`;
  if (id === "rating") return `${up ? "▲" : "▼"} ${Math.abs(d.diff)} ${vs}`;
  return `${up ? "▲" : "▼"} ${Math.abs(d.diff).toLocaleString("he-IL")} ${up ? "יותר" : "פחות"} ${vs}`;
}

function kpiNote(id, m) {
  if (id === "closeRate" && m.closeRate.value !== null) return `${m.closeRate.approved} אושרו, ${m.closeRate.lost} לא יצאו לפועל`;
  if (id === "rating" && m.rating.count) return `מתוך ${m.rating.count} הרצאות שדורגו`;
  if (id === "openPayments" && m.openPayments.value) return `סה״כ ${formatMoney(m.openPayments.sum)}`;
  return "";
}

const timeAgo = (iso, now) => {
  const min = Math.max(0, Math.round((now - new Date(iso)) / 60_000));
  return min < 1 ? "עכשיו" : min === 1 ? "לפני דקה" : `לפני ${min} דקות`;
};

export default function ReportsScreen() {
  const query = useQuery({
    queryKey: ["admin-report-data"],
    queryFn: () => adminLoadReportData(),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: REFRESH_MS,
  });

  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [drill, setDrill] = useState(null);
  const [tab, setTab] = useState("overview");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setPrefs(readReportPrefs());
    setReady(true);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (ready) writeReportPrefs(prefs); }, [ready, prefs]);

  const view = prefs.view;
  const today = todayOf(new Date(now));
  const period = useMemo(
    () => (view.preset === "custom" && view.custom ? view.custom : periodFromPreset(view.preset, { today, yearStart: prefs.yearStart })),
    [view.preset, view.custom, today, prefs.yearStart]
  );

  const data = query.data;
  const report = useMemo(
    () => (data ? buildReport(data, { period, compare: view.compare, filters: view.filters, grain: view.grain, today, yearStart: prefs.yearStart }) : null),
    [data, period, view.compare, view.filters, view.grain, today, prefs.yearStart]
  );

  // כל שינוי בתצוגה מנתק אותה מהתצוגה השמורה שנבחרה (עד ששומרים שוב).
  const setView = (patch) => setPrefs((p) => ({ ...p, view: { ...p.view, ...patch }, activeViewId: null }));
  const allViews = [...BUILT_IN_VIEWS, ...prefs.savedViews];
  const applyView = (id) => {
    const v = allViews.find((x) => x.id === id);
    if (v) setPrefs((p) => ({ ...p, view: sanitizeView(v.state), activeViewId: id }));
  };
  const [viewName, setViewName] = useState("");
  const saveView = (e) => {
    e.preventDefault();
    const name = viewName.trim().slice(0, 60);
    if (!name) return;
    const id = `v${Date.now()}`;
    setPrefs((p) => ({ ...p, savedViews: [...p.savedViews, { id, name, state: p.view }], activeViewId: id }));
    setViewName("");
  };
  const deleteView = (id) => setPrefs((p) => ({ ...p, savedViews: p.savedViews.filter((x) => x.id !== id), activeViewId: p.activeViewId === id ? null : p.activeViewId }));

  const open = (title, ids, subtitle) => setDrill({ title, subtitle: subtitle || `${report.label.title}${report.label.range ? ` · ${report.label.range}` : ""}`, rows: drillRows(report, ids, data.lecturers) });

  const exportCsv = () => {
    const blob = new Blob([toCsv(report, data.lecturers)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `דוח-${period.start}-${period.end}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (query.isLoading || !ready) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" /> טוען את הדוחות…
      </div>
    );
  }
  if (query.isError || !report) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center">
        <p className="text-[17px]">לא הצלחנו לטעון את נתוני הדוח.</p>
        <button type="button" onClick={() => query.refetch()} className="mt-4 rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground">לנסות שוב</button>
      </div>
    );
  }

  const m = report.metrics;
  const order = view.order;
  const hidden = CARDS.filter((c) => !order.includes(c.id));
  const kpis = order.filter((id) => CARDS.find((c) => c.id === id)?.kind === "kpi");
  const sections = order.filter((id) => CARDS.find((c) => c.id === id)?.kind === "section");
  const editProps = (id, list) => ({
    first: list.indexOf(id) === 0,
    last: list.indexOf(id) === list.length - 1,
    onMove: (dir) => setView({ order: moveCard(order, id, dir) }),
    onHide: () => setView({ order: order.filter((x) => x !== id) }),
  });
  const label = (id) => CARDS.find((c) => c.id === id).label;

  const renderSection = (id) => {
    const common = { editing, edit: editProps(id, sections) };
    switch (id) {
      case "trend":
        return (
          <Section key={id} {...common} wide title="הרצאות לאורך זמן" subtitle="לחיצה על עמודה פותחת את ההרצאות שבה.">
            <div className="flex justify-end">
              <select aria-label="חלוקה בגרף" value={view.grain} onChange={(e) => setView({ grain: e.target.value })} className="h-9 rounded-lg border border-border bg-card px-2 text-[14px]">
                <option value="auto">חלוקה אוטומטית</option>
                <option value="week">לפי שבוע</option>
                <option value="month">לפי חודש</option>
                <option value="quarter">לפי רבעון</option>
              </select>
            </div>
            <TrendChart series={report.series} onOpen={(b) => open(`הרצאות · ${b.label}`, b.ids, `${b.held} התקיימו${b.planned ? `, ${b.planned} מתוכננות` : ""}`)} />
          </Section>
        );
      case "loss":
        return (
          <Section key={id} {...common} title="למה פניות לא יצאו לפועל" subtitle={m.closeRate.lost === 1 ? "פנייה אחת בתקופה" : `${m.closeRate.lost} פניות בתקופה`}>
            <BarList rows={report.loss} color="bg-orange-600" empty="אין פניות שלא יצאו לפועל בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
          </Section>
        );
      case "cancels":
        return (
          <Section key={id} {...common} title="מי ביטל הרצאות" subtitle={m.cancelled.value === 0 ? "אף הרצאה לא בוטלה בתקופה" : m.cancelled.value === 1 ? "הרצאה אחת בוטלה או לא התקיימה" : `${m.cancelled.value} הרצאות בוטלו או לא התקיימו`}>
            <BarList rows={report.cancelReasons} color="bg-rose-600" empty="אין הרצאות שבוטלו בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
          </Section>
        );
      case "lecturers":
        return (
          <Section key={id} {...common} full title="מרצים" subtitle="בקשות הזמינות שנשלחו בתקופה, וההרצאות שהתקיימו.">
            <LecturersTable rows={report.lecturers} onOpen={(r) => open(`ההרצאות של ${r.name}`, r.heldIds)} />
          </Section>
        );
      case "categories":
        return (
          <Section key={id} {...common} title="פניות לפי סוג לקוח">
            <BarList rows={report.categories} empty="אין פניות חדשות בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
          </Section>
        );
      case "sources":
        return (
          <Section key={id} {...common} title="פניות לפי מקור">
            <BarList rows={report.sources} empty="אין פניות חדשות בתקופה הזו" onOpen={(r) => open(r.label, r.ids)} />
          </Section>
        );
      default:
        return null;
    }
  };

  const btn = "inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-[15px] font-semibold hover:border-primary/50";

  return (
    <div className="reports-print mx-auto w-full max-w-[1240px] px-5 py-7 md:px-8 md:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-tight">דוחות</h1>
          <p className="mt-1 flex items-center gap-2 text-[14px] text-muted-foreground">
            מתעדכן לפי המצב בפועל · עודכן {timeAgo(data.loadedAt, now)}
            <button type="button" onClick={() => query.refetch()} className="no-print inline-flex items-center gap-1 font-semibold text-primary" aria-label="רענון הנתונים">
              <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} /> רענון
            </button>
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <PeriodPicker
            label={report.label}
            period={period}
            preset={view.preset}
            compare={view.compare}
            yearStart={prefs.yearStart}
            canShift={period.unit !== "all"}
            onPreset={(id) => setView({ preset: id, custom: null })}
            onCustom={(a, b) => setView({ preset: "custom", custom: customPeriod(a, b) })}
            onShift={(dir) => setView({ preset: "custom", custom: shiftPeriod(period, dir) })}
            onCompare={(c) => setView({ compare: c })}
            onYearStart={(y) => setPrefs((p) => ({ ...p, yearStart: y }))}
          />
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className={btn}>{allViews.find((v) => v.id === prefs.activeViewId)?.name || "התצוגות שלי"}</button>
            </PopoverTrigger>
            <PopoverContent dir="rtl" align="start" className="w-[280px] p-2">
              {allViews.map((v) => (
                <div key={v.id} className="flex items-center gap-1">
                  <button type="button" onClick={() => applyView(v.id)} className={`flex-1 rounded-lg px-3 py-2 text-right text-[15px] font-semibold ${prefs.activeViewId === v.id ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}>{v.name}</button>
                  {!v.builtIn && (
                    <button type="button" aria-label={`מחיקת התצוגה ${v.name}`} onClick={() => deleteView(v.id)} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><Trash2 className="h-4 w-4" /></button>
                  )}
                </div>
              ))}
              <form onSubmit={saveView} className="mt-1 flex flex-col gap-2 border-t border-border px-1 pt-2">
                <label className="text-[13px] text-muted-foreground" htmlFor="report-view-name">שמירת הבחירות הנוכחיות כתצוגה</label>
                <div className="flex gap-1.5">
                  <input id="report-view-name" value={viewName} onChange={(e) => setViewName(e.target.value)} placeholder="למשל: דוח לישיבת צוות" maxLength={60} className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-[14px]" />
                  <button type="submit" disabled={!viewName.trim()} className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-[14px] font-semibold text-primary-foreground disabled:opacity-40"><Plus className="h-4 w-4" /> שמירה</button>
                </div>
              </form>
            </PopoverContent>
          </Popover>
          {tab === "overview" && <button type="button" className={editing ? `${btn} border-primary bg-primary text-primary-foreground` : btn} onClick={() => setEditing((e) => !e)}>
            {editing ? <><Check className="h-4 w-4" /> סיום עריכה</> : <><Pencil className="h-4 w-4" /> עריכת המסך</>}
          </button>}
          <Popover>
            <PopoverTrigger asChild><button type="button" className={btn}><Download className="h-4 w-4" /> ייצוא</button></PopoverTrigger>
            <PopoverContent dir="rtl" align="end" className="w-[240px] p-2">
              <button type="button" onClick={exportCsv} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold hover:bg-muted"><Download className="h-4 w-4" /> קובץ לאקסל</button>
              <button type="button" onClick={() => window.print()} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold hover:bg-muted"><Printer className="h-4 w-4" /> הדפסה או PDF</button>
            </PopoverContent>
          </Popover>
        </div>
      </header>

      <div className="no-print mt-4"><FilterBar filters={view.filters} lecturers={data.lecturers} onChange={(f) => setView({ filters: f })} /></div>

      <div role="tablist" aria-label="נושאי הדוח" className="no-print mt-4 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => { setTab(t.id); setEditing(false); }}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-[16px] font-semibold ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "overview" && (
        <TopicTab
          tab={tab}
          fd={report.fd}
          lecturers={data.lecturers}
          paymentTiers={data.paymentTiers}
          period={period}
          grain={view.grain}
          onGrain={(g) => setView({ grain: g })}
          yearStart={prefs.yearStart}
          open={open}
        />
      )}

      {tab === "overview" && <>

      <section className="mt-5 rounded-2xl bg-primary px-6 py-4 text-[18px] leading-relaxed text-primary-foreground">
        <b>בקצרה:</b> {report.summary}
        {report.compare?.partial && <span className="block text-[14px] opacity-85">ההשוואה היא לאותו מספר ימים מתחילת {report.compare.label.title}, כי התקופה עוד לא נגמרה.</span>}
      </section>

      {report.unconfirmed.value > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3 text-[15px] text-amber-950">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            {report.unconfirmed.value === 1 ? "הרצאה אחת שמועדה עבר עוד לא סומנה" : `${report.unconfirmed.value} הרצאות שמועדן עבר עוד לא סומנו`} כ״התקיימה״ או כ״בוטלה״. הן לא נספרות בדוח עד שיסומנו.
          </span>
          <button type="button" className="font-semibold text-amber-900 underline" onClick={() => open("הרצאות שמחכות לעדכון", report.unconfirmed.ids, "מועד ההרצאה עבר")}>לעדכון</button>
        </div>
      )}
      {data.truncated && <p className="mt-3 text-[14px] text-red-700">יש יותר מ־5,000 רשומות, והדוח מציג רק חלק מהן.</p>}

      {editing && (
        <p className="no-print mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[15px]">מצב עריכה: החצים מזיזים כרטיס, ✕ מסתיר אותו. כרטיסים מוסתרים נמצאים למטה. השינויים נשמרים אוטומטית.</p>
      )}

      {kpis.length > 0 && (
        <section aria-label="מספרים מרכזיים" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((id) => (
            <KpiCard
              key={id}
              label={label(id)}
              value={kpiValue(id, m)}
              help={KPI_HELP[id]}
              deltaText={deltaText(id, m, report.compare)}
              tone={m[id].delta?.tone}
              note={kpiNote(id, m) || (id === "held" && report.ongoing && m.planned.value ? `ועוד ${m.planned.value} מתוכננות עד סוף התקופה` : "")}
              onOpen={() => open(label(id), m[id].ids)}
              editing={editing}
              edit={editProps(id, kpis)}
            />
          ))}
        </section>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">{sections.map(renderSection)}</div>

      {editing && hidden.length > 0 && (
        <section className="no-print mt-4 rounded-2xl border border-dashed border-border bg-card p-5">
          <h2 className="text-[17px] font-bold">כרטיסים שאפשר להוסיף</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {hidden.map((c) => (
              <button key={c.id} type="button" onClick={() => setView({ order: [...order, c.id] })} className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-border px-3 text-[14px] font-semibold hover:border-primary">
                <Plus className="h-4 w-4" /> {c.label}
              </button>
            ))}
          </div>
        </section>
      )}

      </>}

      <p className="mt-6 text-[13px] text-muted-foreground">
        הרצאות נספרות לפי תאריך ההרצאה, ופניות לפי תאריך הפתיחה. פניות שיובאו מ־Monday נספרות לפי יום הייבוא.
        {" "}רוצה לראות מה קרה בפנייה מסוימת? <Link to="/dashboard" className="font-semibold text-primary">ללוח הראשי</Link>
      </p>

      <DrillSheet drill={drill} onClose={() => setDrill(null)} />
    </div>
  );
}
