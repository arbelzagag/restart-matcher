// מסך הדוחות: שאלות במילים פשוטות. במסך הראשי — משפט אחד על התקופה וארבע שאלות מרכזיות;
// לחיצה על שאלה פותחת את התשובה המלאה, שאפשר לשנות במקום ("הצג לפי", סוג הגרף) ולשמור.
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Loader2, RefreshCw, Download, Printer, SlidersHorizontal, ArrowRight, Info, Star, X, AlertTriangle, ChevronRight, ChevronLeft, Plus, LayoutGrid } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { adminLoadReportData } from "@/lib/report-fns";
import { buildReport, periodFromPreset, customPeriod, shiftPeriod, comparePeriod, applyFilters, addDays, daysBetween, drillRows, toCsv, viewCsv, todayOf, PRESETS, EMPTY_FILTERS } from "@/lib/reports";
import { READY_REPORTS, EMPTY_SPEC, buildCustom, sanitizeSpec, DIM_LABEL } from "@/lib/report-builder";
import CustomReportView from "./CustomReportView";
import { metricContext, measureSeries } from "@/lib/report-metrics";
import { tiersFromStored } from "@/lib/payment-split";
import { peopleDrill, answerDrill, QUESTIONS, QUESTION_BY_ID, COLORS, answerOf, BY_LABELS } from "@/lib/report-questions";
import { DEFAULT_PREFS, readReportPrefs, writeReportPrefs } from "@/lib/report-prefs";
import FilterBar from "./FilterBar";
import DrillSheet from "./DrillSheet";
import { Columns, Rows, Funnel, Legend, Sparkline, SplitBar, MiniFunnel } from "./ReportVisuals";

// הנתונים נטענים מחדש בכל כניסה למסך, בחזרה ללשונית ובכל 5 דקות — כך המספרים תמיד לפי המצב בפועל.
const REFRESH_MS = 5 * 60_000;
const MAIN_PRESETS = [["this_month", "החודש"], ["this_quarter", "הרבעון"], ["this_year", "השנה"]];

const timeAgo = (iso, now) => {
  const min = Math.max(0, Math.round((now - new Date(iso)) / 60_000));
  return min < 1 ? "עכשיו" : min === 1 ? "לפני דקה" : `לפני ${min} דקות`;
};

const card = "rounded-[22px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]";
const chip = (on) =>
  `inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`;
const iconBtn = "flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/50";

function PeriodControl({ prefs, period, label, onPreset, onCustom, onShift }) {
  const [from, setFrom] = useState(period.start);
  const [to, setTo] = useState(period.end);
  const isMain = MAIN_PRESETS.some(([id]) => id === prefs.preset);
  const other = !isMain ? (PRESETS.find((p) => p.id === prefs.preset)?.label || label.range) : "";
  return (
    <div className="flex items-center gap-1 rounded-full border border-border bg-muted/50 p-1">
      {MAIN_PRESETS.map(([id, text]) => (
        <button key={id} type="button" onClick={() => onPreset(id)} className={`h-9 rounded-full px-4 text-[15px] font-semibold transition-colors ${prefs.preset === id ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          {text}
        </button>
      ))}
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" className={`h-9 max-w-[180px] truncate rounded-full px-4 text-[15px] font-semibold ${!isMain ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            {other || "עוד…"}
          </button>
        </PopoverTrigger>
        <PopoverContent dir="rtl" align="end" className="w-[290px] p-3">
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.filter((p) => !MAIN_PRESETS.some(([id]) => id === p.id)).map((p) => (
              <button key={p.id} type="button" onClick={() => onPreset(p.id)} className={chip(prefs.preset === p.id)}>{p.label}</button>
            ))}
          </div>
          {period.unit !== "all" && (
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[14px]">
              <button type="button" onClick={() => onShift(-1)} className="inline-flex items-center gap-1 font-semibold text-primary"><ChevronRight className="h-4 w-4" /> הקודם</button>
              <span className="text-muted-foreground">{label.range}</span>
              <button type="button" onClick={() => onShift(1)} className="inline-flex items-center gap-1 font-semibold text-primary">הבא <ChevronLeft className="h-4 w-4" /></button>
            </div>
          )}
          <form
            className="mt-3 flex flex-col gap-2 border-t border-border pt-3"
            onSubmit={(e) => { e.preventDefault(); if (from && to && from <= to) onCustom(from, to); }}
          >
            <span className="text-[13px] text-muted-foreground">טווח תאריכים משלך</span>
            <div className="flex items-center gap-1.5">
              <input type="date" aria-label="מתאריך" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-[14px]" />
              <span>–</span>
              <input type="date" aria-label="עד תאריך" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-[14px]" />
            </div>
            <button type="submit" disabled={!from || !to || from > to} className="h-9 rounded-lg bg-primary text-[14px] font-semibold text-primary-foreground disabled:opacity-40">הצגה</button>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function InfoTip({ text }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label="איך זה נספר" className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"><Info className="h-4 w-4" /></button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-[300px] text-[14px] leading-relaxed">{text}</PopoverContent>
    </Popover>
  );
}

// ---------- כרטיסי השאלות במסך הראשי ----------

function QuestionCard({ q, onOpen, children, value, unit, note }) {
  return (
    <button type="button" onClick={onOpen} className={`${card} group flex min-h-[210px] flex-col gap-3 p-5 text-right transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md`}>
      <span className="flex w-full items-center justify-between text-[16px] font-bold">
        {q.title}
        <ArrowRight className="h-4 w-4 rotate-180 text-muted-foreground transition-transform group-hover:-translate-x-1" />
      </span>
      <span className="flex items-baseline gap-2">
        <span className="text-[40px] font-extrabold leading-none text-foreground">{value}</span>
        <span className="text-[14px] text-muted-foreground">{unit}</span>
      </span>
      <span className="mt-auto w-full">{children}</span>
      {note && <span className="text-[13px] text-muted-foreground">{note}</span>}
    </button>
  );
}

function HomeCards({ ctx, period, yearStart, openQ }) {
  const s = Object.fromEntries(["lectures", "inquiries", "lecturers", "cancels"].map((id) => [id, QUESTION_BY_ID[id].summary(ctx, period)]));
  const spark = measureSeries(ctx, ["held"], period, "auto", yearStart).map((b) => b.values.held.value);
  const cancelParts = [{ label: "בוטלו", value: s.cancels.count, color: COLORS.bad }, { label: "שאר", value: Math.max(0, s.cancels.planned - s.cancels.count), color: "#cfe9eb" }];
  return (
    <section aria-label="שאלות מרכזיות" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <QuestionCard q={QUESTION_BY_ID.lectures} onOpen={() => openQ("lectures")} value={s.lectures.value} unit={s.lectures.unit} note={s.lectures.scheduled ? `ועוד ${s.lectures.scheduled.toLocaleString("he-IL")} משובצות` : ""}>
        <Sparkline values={spark} />
      </QuestionCard>
      <QuestionCard q={QUESTION_BY_ID.inquiries} onOpen={() => openQ("inquiries")} value={s.inquiries.value} unit={s.inquiries.unit}>
        <MiniFunnel steps={s.inquiries.funnel} />
      </QuestionCard>
      <QuestionCard q={QUESTION_BY_ID.lecturers} onOpen={() => openQ("lecturers")} value={s.lecturers.value} unit={s.lecturers.unit}>
        <SplitBar parts={s.lecturers.parts} />
        <span className="mt-2 block"><Legend items={s.lecturers.parts.map((p) => ({ label: `${p.label} ${p.value}`, color: p.color }))} /></span>
      </QuestionCard>
      <QuestionCard q={QUESTION_BY_ID.cancels} onOpen={() => openQ("cancels")} value={s.cancels.value} unit={s.cancels.unit} note={s.cancels.note}>
        <SplitBar parts={cancelParts} />
      </QuestionCard>
    </section>
  );
}

// ---------- מסך התשובה ----------

function QuestionView({ ctx, period, state, setState, yearStart, open, openAnswers, onBack, onSave, saved }) {
  const a = answerOf(ctx, period, { id: state.q, by: state.by, kind: state.kind, yearStart });
  const [name, setName] = useState("");
  // חלק בגרף של תשובות מרצים פותח רשימה לפי מרצה; כל השאר — את הפניות.
  const drillable = a.noDrill ? undefined : (title, ids, more) => (more ? openAnswers(title, more) : open(title, ids));
  const isSaved = saved.some((x) => x.q === a.id && x.by === a.by && x.kind === a.kind);
  return (
    <section className="mt-6">
      <button type="button" onClick={onBack} className="no-print inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary">
        <ArrowRight className="h-4 w-4" /> כל השאלות
      </button>
      <h2 className="mt-3 text-[18px] font-semibold text-muted-foreground">{a.title}</h2>
      <p className="mt-1 flex items-start gap-1 text-[26px] font-bold leading-snug md:text-[30px]">
        <span>{a.answer}</span>
        <InfoTip text={a.info} />
      </p>

      <div className="no-print mt-5 flex flex-wrap items-center gap-2">
        <span className="text-[14px] text-muted-foreground">הצג לפי</span>
        {a.bys.map((b) => (
          <button key={b.id} type="button" onClick={() => setState({ ...state, by: b.id })} className={chip(a.by === b.id)}>{b.label}</button>
        ))}
        {a.kinds.length > 1 && (
          <span className="ms-auto flex items-center gap-1 rounded-full border border-border bg-muted/50 p-1">
            {a.kinds.map((k) => (
              <button key={k.id} type="button" onClick={() => setState({ ...state, kind: k.id })} className={`h-8 rounded-full px-3 text-[13px] font-semibold ${a.kind === k.id ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{k.label}</button>
            ))}
          </span>
        )}
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={chip(isSaved)} disabled={isSaved}><Star className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} /> {isSaved ? "שמור" : "שמירה"}</button>
          </PopoverTrigger>
          <PopoverContent dir="rtl" align="end" className="w-[280px] p-3">
            <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { onSave(name, a); setName(""); } }} className="flex flex-col gap-2">
              <label htmlFor="saved-report-name" className="text-[13px] text-muted-foreground">שם לדוח (יופיע ב״הדוחות שלי״)</label>
              <input id="saved-report-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="למשל: מרצים לישיבת צוות" className="h-9 rounded-lg border border-border bg-background px-2 text-[14px]" />
              <button type="submit" disabled={!name.trim()} className="h-9 rounded-lg bg-primary text-[14px] font-semibold text-primary-foreground disabled:opacity-40">שמירה</button>
            </form>
          </PopoverContent>
        </Popover>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
        <div className={`${card} p-5 md:p-6`}>
          {a.visual.kind === "funnel" ? (
            <Funnel steps={a.visual.steps} onOpen={drillable} />
          ) : (
            <>
              {a.visual.legend.length > 1 && <div className="mb-3"><Legend items={a.visual.legend} /></div>}
              {a.visual.kind === "rows"
                ? <div className={a.visual.groups.length > 14 ? "max-h-[620px] overflow-y-auto pe-1" : ""}><Rows groups={a.visual.groups} money={a.money} onOpen={drillable} /></div>
                : <div className={a.visual.groups.length > 14 ? "overflow-x-auto" : ""}><Columns groups={a.visual.groups} money={a.money} onOpen={drillable} /></div>}
            </>
          )}
          {a.notes.length > 0 && (
            <ul className="mt-4 space-y-1.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13.5px] text-amber-900">
              {a.notes.map((t) => <li key={t} className="flex gap-2"><span aria-hidden>ⓘ</span><span>{t}</span></li>)}
            </ul>
          )}
          {!a.noDrill && <p className="mt-4 text-[13px] text-muted-foreground">{a.id === "joined" ? "לחיצה על פס פותחת את המרצים שמאחוריו." : a.id === "lecturers" || a.id === "declines" ? "לחיצה על חלק צבעוני פותחת את המרצים והפניות שמאחוריו." : "לחיצה על חלק צבעוני פותחת את הפניות שמאחוריו."}</p>}
        </div>
        <aside className={`${card} p-5`}>
          <h3 className="text-[16px] font-bold">{a.side.title}</h3>
          {a.side.declined && (
            a.side.declined.length ? (
              <div className="mt-3 flex max-h-[420px] flex-col gap-2 overflow-y-auto pe-1">
                {a.side.declined.map((L) => (
                  <details key={L.lecturerId || "none"} className="rounded-xl border border-border">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-[15px] font-bold">
                      <span>{L.name}</span>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[13px] tabular-nums">{L.items.length === 1 ? "פעם אחת" : `${L.items.length} פעמים`}</span>
                    </summary>
                    <ul className="flex flex-col divide-y divide-border border-t border-border">
                      {L.items.map((it) => (
                        <li key={it.key}>
                          <Link to="/inquiries/$id" params={{ id: it.oppId }} className="block px-3 py-2 hover:bg-muted/60 hover:text-primary">
                            <span className="flex items-baseline justify-between gap-3 text-[14.5px] font-semibold">
                              <span>{it.org || it.title || "פנייה"}</span>
                              <span className="shrink-0 text-[12.5px] font-normal tabular-nums text-muted-foreground">{it.day ? String(it.day).split("-").reverse().join("/") : ""}</span>
                            </span>
                            <span className="mt-0.5 block text-[13px] text-muted-foreground">{[it.answer, it.reason && `סיבה: ${it.reason}`].filter(Boolean).join(" · ")}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-[14px] text-muted-foreground">{a.side.empty}</p>
            )
          )}
          {a.side.declined && a.side.moreTitle && <h3 className="mt-5 text-[16px] font-bold">{a.side.moreTitle}</h3>}
          {a.side.cancelled ? (
            a.side.cancelled.length ? (
              <ul className="mt-3 flex max-h-[480px] flex-col divide-y divide-border overflow-y-auto pe-1">
                {a.side.cancelled.map((r) => (
                  <li key={r.key}>
                    <Link to="/inquiries/$id" params={{ id: r.oppId }} className="block py-2.5 hover:text-primary">
                      <span className="flex items-baseline justify-between gap-3 text-[15px] font-semibold">
                        <span>{r.label}</span>
                        <span className="shrink-0 text-[13px] font-normal tabular-nums text-muted-foreground">{r.day ? r.day.split("-").reverse().join("/") : ""}</span>
                      </span>
                      <span className="mt-0.5 block text-[13.5px] text-muted-foreground">{r.lecturer} · סיבה: {r.reason}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[14px] text-muted-foreground">{a.side.empty}</p>
            )
          ) : a.side.groups ? (
            a.side.groups.length ? (
              <div className="mt-3 flex max-h-[480px] flex-col gap-2 overflow-y-auto pe-1">
                {a.side.groups.map((g) => (
                  <details key={g.label} open className="rounded-xl border border-border">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-[15px] font-bold">
                      <span>{g.label}</span>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[13px] tabular-nums">{g.rows.length}</span>
                    </summary>
                    <ul className="flex flex-col divide-y divide-border border-t border-border">
                      {g.rows.map((r) => (
                        <li key={r.key}>
                          <Link to="/lecturers/$lecturerId" params={{ lecturerId: r.lecturerId }} className="block px-3 py-2 text-[14.5px] hover:bg-muted/60 hover:text-primary">{r.label}</Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-[14px] text-muted-foreground">{a.side.empty}</p>
            )
          ) : a.side.rows.length ? (
            <ul className={`mt-3 flex flex-col divide-y divide-border ${a.side.lecturers ? "max-h-[440px] overflow-y-auto pe-1" : ""}`}>
              {a.side.rows.map((r) => (
                <li key={r.key || r.label}>
                  {r.lecturerId ? (
                    <Link to="/lecturers/$lecturerId" params={{ lecturerId: r.lecturerId }} className="flex w-full items-center justify-between gap-3 py-2.5 text-right text-[15px] hover:text-primary">
                      <span>{r.label}</span>
                      <span className="text-[13px] text-muted-foreground">{r.value}</span>
                    </Link>
                  ) : (
                  <button type="button" disabled={!r.ids?.length || a.noDrill} onClick={() => open(r.label, r.ids)} className="flex w-full items-center justify-between gap-3 py-2.5 text-right text-[15px] enabled:hover:text-primary">
                    <span>{r.label}</span>
                    <span className="font-bold tabular-nums">{r.value}</span>
                  </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[14px] text-muted-foreground">{a.side.empty}</p>
          )}
                  {a.side.missing && (
            <>
              <h3 className="mt-5 text-[16px] font-bold">{a.side.missingTitle}</h3>
              {a.side.missing.length ? (
                <ul className="mt-2 flex max-h-[420px] flex-col divide-y divide-border overflow-y-auto pe-1">
                  {a.side.missing.map((r) => (
                    <li key={r.key}>
                      <Link to="/inquiries/$id" params={{ id: r.oppId }} className="block py-2.5 hover:text-primary">
                        <span className="flex items-baseline justify-between gap-3 text-[15px] font-semibold">
                          <span>{r.label}</span>
                          <span className="shrink-0 text-[13px] font-normal tabular-nums text-muted-foreground">{r.day ? r.day.split("-").reverse().join("/") : ""}</span>
                        </span>
                        <span className="mt-0.5 block text-[13.5px] text-muted-foreground">{r.lecturer} · {r.reason}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[14px] text-muted-foreground">לכל ההרצאות שהתקיימו יש משוב</p>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

// ---------- המסך ----------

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
  const [drill, setDrill] = useState(null);
  const [view, setView] = useState(null); // null = המסך הראשי; אחרת { q, by, kind }
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setPrefs(readReportPrefs());
    setReady(true);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (ready) writeReportPrefs(prefs); }, [ready, prefs]);

  const today = todayOf(new Date(now));
  const period = useMemo(
    () => (prefs.preset === "custom" && prefs.custom ? prefs.custom : periodFromPreset(prefs.preset, { today, yearStart: prefs.yearStart })),
    [prefs.preset, prefs.custom, today, prefs.yearStart]
  );
  const data = query.data;
  const report = useMemo(
    () => (data ? buildReport(data, { period, compare: "previous", filters: prefs.filters, today, yearStart: prefs.yearStart }) : null),
    [data, period, prefs.filters, today, prefs.yearStart]
  );
  const ctx = useMemo(
    () => (report ? metricContext(report.fd, data.lecturers, { tiers: tiersFromStored(data.paymentTiers), reasons: data.reasons }) : null),
    [report, data]
  );

  // ״דוח משלך״: הסינון של הדוח מצטרף לסינון הכללי. נתונים מסוננים נשמרים לפי הסינון, כדי לא לחשב שוב בכל לחיצה.
  const ctxCache = useRef(new Map());
  useEffect(() => { ctxCache.current = new Map(); }, [data, prefs.filters]);
  const ctxFor = (spec) => {
    const filters = { ...prefs.filters, ...Object.fromEntries(Object.entries(spec.filters || {}).filter(([, v]) => v)) };
    const key = JSON.stringify(filters);
    if (!ctxCache.current.has(key)) ctxCache.current.set(key, metricContext(applyFilters(data, filters), data.lecturers, { tiers: tiersFromStored(data.paymentTiers), reasons: data.reasons }));
    return ctxCache.current.get(key);
  };
  // השוואה הוגנת: תקופה שעוד לא נגמרה מושווית לאותו מספר ימים מתחילת התקופה הקודמת.
  const prevForCustom = (() => {
    const p = comparePeriod(period, "previous");
    if (!p || !report?.ongoing) return p;
    return { ...p, end: addDays(p.start, daysBetween(period.start, today)) };
  })();
  const saveCustom = (name, spec, savedId) => {
    const id = savedId || `c${Date.now()}`;
    const item = { id, name: name.slice(0, 60), custom: spec };
    patch({ saved: savedId ? prefs.saved.map((x) => (x.id === savedId ? item : x)) : [...prefs.saved, item] });
    setView({ custom: spec, name: item.name, savedId: id });
  };
  const duplicateCustom = (name, spec) => saveCustom(`עותק של ${name}`.slice(0, 60), spec);

  const patch = (p) => setPrefs((x) => ({ ...x, ...p }));
  const openAnswers = (title, { kind, events }) => setDrill({
    title, subtitle: `${report.label.title}${report.label.range ? ` · ${report.label.range}` : ""}`,
    ...(kind === "people" ? { people: peopleDrill(ctx, events) } : { lecturers: answerDrill(ctx, events, report.accounts) }),
  });
  const open = (title, ids, subtitle) => setDrill({ title, subtitle: subtitle || `${report.label.title}${report.label.range ? ` · ${report.label.range}` : ""}`, rows: drillRows(report, ids, data.lecturers) });
  const openQ = (q) => { setView({ q, by: undefined, kind: undefined }); window.scrollTo?.({ top: 0 }); };
  const save = (name, a) => patch({ saved: [...prefs.saved, { id: `s${Date.now()}`, name: name.trim().slice(0, 60), q: a.id, by: a.by, kind: a.kind }] });
  const removeSaved = (id) => patch({ saved: prefs.saved.filter((x) => x.id !== id) });

  // מייצא את מה שפתוח על המסך: שאלה, דוח משלך, או הסיכום הכללי במסך הראשי.
  const exportCsv = () => {
    const range = `${report.label.title}${report.label.range ? ` (${report.label.range})` : ""}`;
    let csv, name = "דוח";
    if (view?.q) {
      const a = answerOf(ctx, period, { id: view.q, by: view.by, kind: view.kind, yearStart: prefs.yearStart });
      csv = viewCsv(report, data.lecturers, { title: a.title, range, answer: a.answer, byLabel: BY_LABELS[a.by] || "", visual: a.visual, side: a.side });
      name = a.title.replace(/[?״"]/g, "");
    } else if (view?.custom) {
      const spec = sanitizeSpec(view.custom);
      const r = buildCustom(ctxFor(spec), period, spec, { prev: prevForCustom, yearStart: prefs.yearStart });
      csv = viewCsv(report, data.lecturers, { title: view.name || "דוח משלך", range, byLabel: DIM_LABEL(spec.by), visual: r.visual, side: r.side });
      name = view.name || "דוח משלך";
    } else {
      csv = toCsv(report, data.lecturers);
    }
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.trim()}-${period.start}-${period.end}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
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

  const [headline, ...rest] = report.summary.split(/(?<=\.)\s+/);
  const activeFilters = Object.keys(EMPTY_FILTERS).filter((k) => prefs.filters[k]).length;

  return (
    <div className="reports-print mx-auto w-full max-w-[1240px] px-5 py-7 md:px-8 md:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-tight">דוחות</h1>
        <div className="no-print flex flex-wrap items-center gap-2">
          <PeriodControl
            key={`${period.start}-${period.end}`}
            prefs={prefs}
            period={period}
            label={report.label}
            onPreset={(id) => patch({ preset: id, custom: null })}
            onCustom={(a, b) => patch({ preset: "custom", custom: customPeriod(a, b) })}
            onShift={(dir) => patch({ preset: "custom", custom: shiftPeriod(period, dir) })}
          />
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" aria-label="סינון" className={`${iconBtn} relative`}>
                <SlidersHorizontal className="h-[18px] w-[18px]" />
                {activeFilters > 0 && <span className="absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{activeFilters}</span>}
              </button>
            </PopoverTrigger>
            <PopoverContent dir="rtl" align="end" className="w-[340px] p-4">
              <FilterBar filters={prefs.filters} lecturers={data.lecturers} onChange={(f) => patch({ filters: f })} />
              <label className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[14px]">
                השנה מתחילה ב־
                <select value={prefs.yearStart} onChange={(e) => patch({ yearStart: Number(e.target.value) })} className="h-9 rounded-lg border border-border bg-background px-2">
                  <option value={1}>ינואר</option>
                  <option value={9}>ספטמבר (שנת לימודים)</option>
                </select>
              </label>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild><button type="button" aria-label="ייצוא" className={iconBtn}><Download className="h-[18px] w-[18px]" /></button></PopoverTrigger>
            <PopoverContent dir="rtl" align="end" className="w-[220px] p-2">
              <button type="button" onClick={exportCsv} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold hover:bg-muted"><Download className="h-4 w-4" /> קובץ לאקסל</button>
              <button type="button" onClick={() => window.print()} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[15px] font-semibold hover:bg-muted"><Printer className="h-4 w-4" /> הדפסה או PDF</button>
            </PopoverContent>
          </Popover>
        </div>
      </header>

      {!view && (
        <>
          <section className="mt-6">
            <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
              {report.label.title}{report.label.range ? ` · ${report.label.range}` : ""} · עודכן {timeAgo(data.loadedAt, now)}
              <button type="button" onClick={() => query.refetch()} className="no-print inline-flex items-center text-primary" aria-label="רענון הנתונים">
                <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} />
              </button>
            </p>
            <h2 className="mt-2 max-w-[900px] text-[28px] font-extrabold leading-tight md:text-[36px]">{headline}</h2>
            {rest.length > 0 && <p className="mt-2 max-w-[900px] text-[17px] text-muted-foreground">{rest.join(" ")}</p>}
          </section>

          {report.unconfirmed.value > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-[18px] border border-amber-300 bg-amber-50 px-5 py-3 text-[15px] text-amber-950">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span className="flex-1">
                {report.unconfirmed.value === 1 ? "הרצאה אחת שמועדה עבר עוד לא סומנה" : `${report.unconfirmed.value} הרצאות שמועדן עבר עוד לא סומנו`} כ״התקיימה״ או כ״בוטלה״, ולכן לא נספרות.
              </span>
              <button type="button" className="font-semibold text-amber-900 underline" onClick={() => open("הרצאות שמחכות לעדכון", report.unconfirmed.ids, "מועד ההרצאה עבר")}>לעדכון</button>
            </div>
          )}
          {data.truncated && <p className="mt-3 text-[14px] text-red-700">יש יותר מ־5,000 רשומות, והדוח מציג רק חלק מהן.</p>}

          <HomeCards ctx={ctx} period={period} yearStart={prefs.yearStart} openQ={openQ} />

          <section className="no-print mt-8">
            <h2 className="text-[17px] font-bold">עוד שאלות</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {QUESTIONS.filter((q) => !q.home).map((q) => (
                <button key={q.id} type="button" onClick={() => openQ(q.id)} className={chip(false)}>{q.title}</button>
              ))}
              <button type="button" onClick={() => setView({ custom: EMPTY_SPEC, name: "" })} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-primary/60 bg-accent/40 px-3.5 text-[14px] font-semibold text-primary hover:bg-accent">
                <Plus className="h-4 w-4" /> דוח משלך
              </button>
            </div>
          </section>

          <section className="no-print mt-6">
            <h2 className="flex items-center gap-2 text-[17px] font-bold"><LayoutGrid className="h-4 w-4 text-muted-foreground" /> דוחות מוכנים</h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">אפשר לפתוח, לשנות ולשמור עותק משלך.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {READY_REPORTS.map((r) => (
                <button key={r.id} type="button" onClick={() => { if (r.preset) patch({ preset: r.preset, custom: null }); setView({ custom: r.spec, name: r.name, readyId: r.id }); }} className={chip(false)}>{r.name}</button>
              ))}
            </div>
          </section>

          {prefs.saved.length > 0 && (
            <section className="no-print mt-6">
              <h2 className="text-[17px] font-bold">הדוחות שלי</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {prefs.saved.map((s) => (
                  <span key={s.id} className="inline-flex h-9 items-center rounded-full border border-primary/30 bg-accent text-[14px] font-semibold text-accent-foreground">
                    <button type="button" onClick={() => setView(s.custom ? { custom: s.custom, name: s.name, savedId: s.id } : { q: s.q, by: s.by, kind: s.kind })} className="inline-flex h-full items-center gap-1.5 ps-3.5 pe-1"><Star className="h-3.5 w-3.5 fill-current" /> {s.name}</button>
                    <button type="button" aria-label={`מחיקת הדוח ${s.name}`} onClick={() => removeSaved(s.id)} className="me-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-background/70"><X className="h-3.5 w-3.5" /></button>
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {view?.custom && (
        <CustomReportView
          key={view.savedId || view.readyId || "new"}
          ctxFor={ctxFor}
          period={period}
          prev={prevForCustom}
          state={view}
          setState={setView}
          yearStart={prefs.yearStart}
          lecturers={data.lecturers}
          open={(title, ids, more) => (more ? openAnswers(title, more) : open(title, ids))}
          onBack={() => setView(null)}
          onSave={saveCustom}
          onDuplicate={duplicateCustom}
        />
      )}

      {view && !view.custom && (
        <QuestionView ctx={ctx} period={period} state={view} setState={setView} yearStart={prefs.yearStart} open={open} openAnswers={openAnswers} onBack={() => setView(null)} onSave={save} saved={prefs.saved} />
      )}

      <p className="mt-8 text-[13px] text-muted-foreground">
        הרצאות נספרות לפי תאריך ההרצאה, ופניות לפי תאריך הפתיחה. פניות שיובאו מ־Monday נספרות לפי יום הייבוא.
        {" "}רוצה לראות מה קרה בפנייה מסוימת? <Link to="/dashboard" className="font-semibold text-primary">ללוח הראשי</Link>
      </p>

      <DrillSheet drill={drill} onClose={() => setDrill(null)} />
    </div>
  );
}
