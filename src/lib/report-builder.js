// ״דוח משלך״ — בסגנון Mixpanel: בוחרים מה לספור (מדד אחד או כמה), לפי מה לפצל, סינון, סוג גרף והשוואה לתקופה הקודמת.
// אפשר גם לשנות שם לערך, לאחד כמה ערכים לקבוצה אחת ולהסתיר ערכים. החישובים — אותם מדדים של report-metrics.
import { EMPTY_FILTERS, formatMoney } from "@/lib/reports";
import { BREAKDOWNS, measure, measureSeries } from "@/lib/report-metrics";

// ---------- הקטלוג: מה אפשר לספור ----------

const OPP = ["lecturer", "category", "source", "format", "payType", "returning"];
const CHECK = ["lecturer", "category", "source", "answerKind", "declineReason", "answeredBy"];

// show: count = כמה פעמים · sum = סכום בשקלים · avg = ממוצע. dims = לפי מה אפשר לפצל.
export const CATALOG = [
  { title: "הרצאות", items: [
    { id: "held", label: "הרצאות שהתקיימו", dims: OPP },
    { id: "cancelled", label: "הרצאות שבוטלו", dims: [...OPP, "cancelReason"] },
    { id: "scheduled", label: "הרצאות משובצות", dims: OPP },
    { id: "dateChanges", label: "שינויי מועד", dims: ["dateReason", "afterAssignment", "actor", "category", "source"] },
  ] },
  { title: "פניות", items: [
    { id: "newInquiries", label: "פניות שנכנסו", dims: [...OPP, "oppStage"] },
    { id: "closed", label: "פניות שנסגרו", dims: OPP },
    { id: "lost", label: "פניות שלא יצאו לפועל", dims: [...OPP, "lossReason"] },
    { id: "openNow", label: "פניות שעדיין פתוחות", dims: ["oppStage", ...OPP] },
  ] },
  { title: "מרצים", items: [
    { id: "asked", label: "בקשות זמינות שנשלחו", dims: CHECK },
    { id: "available", label: "אמרו שיכולים", dims: CHECK },
    { id: "unavailable", label: "אמרו שלא יכולים", dims: CHECK },
    { id: "noReply", label: "עוד לא ענו", dims: CHECK },
    { id: "altProposed", label: "הציעו מועד אחר", dims: ["lecturer", "category", "source"] },
    { id: "withdrawals", label: "חזרו בהם", dims: ["lecturer", "category", "source"] },
    { id: "answers", label: "תשובות של מרצים", dims: CHECK },
    { id: "responseHours", label: "זמן תגובה ממוצע (שעות)", show: "avg", dims: ["lecturer", "category", "source"] },
  ] },
  { title: "כסף ומשוב", items: [
    { id: "revenue", label: "הכנסות", show: "sum", dims: OPP },
    { id: "unpaid", label: "חוב של לקוחות (לא שולם)", show: "sum", dims: OPP },
    { id: "closedPaid", label: "פניות שהושלמו", dims: OPP },
    { id: "lecturerDue", label: "מגיע למרצים", show: "sum", dims: OPP },
    { id: "lecturerOpen", label: "עוד לא שולם למרצים", show: "sum", dims: OPP },
    { id: "feedbackFilled", label: "משובים שמולאו", dims: ["category", "source", "format"] },
    { id: "rating", label: "דירוג ממוצע", show: "avg", dims: ["lecturer", "category", "source", "format"] },
  ] },
  { title: "מאגר ופעולות", items: [
    { id: "lecturersJoined", label: "מרצים שהצטרפו", dims: ["stage"] },
    { id: "actions", label: "פעולות במערכת", dims: ["actor"] },
  ] },
];
export const ITEM_BY_ID = Object.fromEntries(CATALOG.flatMap((g) => g.items).map((i) => [i.id, i]));
export const MAX_METRICS = 3;
export const KINDS = [{ id: "columns", label: "עמודות" }, { id: "rows", label: "פסים" }];
const PALETTE = ["#00717a", "#e8836b", "#f2b84b"];

export const DIM_LABEL = (dim) => (dim === "time" ? "זמן" : dim === "" ? "בלי פיצול" : BREAKDOWNS[dim]?.label || dim);

// הפיצולים שמתאימים לכל המדדים שנבחרו (״זמן״ ו״בלי פיצול״ תמיד).
export function dimsFor(metrics) {
  const lists = metrics.map((m) => ITEM_BY_ID[m]?.dims || []);
  const common = lists.length ? lists.reduce((a, b) => a.filter((x) => b.includes(x))) : [];
  return ["time", ...common, ""];
}

// ---------- הגדרת הדוח ----------

export const EMPTY_SPEC = { metrics: ["held"], by: "time", filters: EMPTY_FILTERS, kind: "columns", compare: true, labels: {}, hidden: [], merge: {} };

const str = (v, n = 60) => (typeof v === "string" ? v.trim().slice(0, n) : "");

// הגדרה שמורה → הגדרה תקינה. מדד שלא קיים יורד, פיצול שלא מתאים חוזר ל״זמן״.
export function sanitizeSpec(x = {}) {
  const metrics = [...new Set((Array.isArray(x.metrics) ? x.metrics : []).filter((m) => ITEM_BY_ID[m]))].slice(0, MAX_METRICS);
  const ms = metrics.length ? metrics : EMPTY_SPEC.metrics;
  const filters = { ...EMPTY_FILTERS };
  for (const k of Object.keys(EMPTY_FILTERS)) if (typeof x.filters?.[k] === "string") filters[k] = x.filters[k].slice(0, 64);
  const obj = (o, valid) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, v]) => k.length <= 64 && valid(v)).slice(0, 50).map(([k, v]) => [k, str(v)]));
  return {
    metrics: ms,
    by: dimsFor(ms).includes(x.by) ? x.by : "time",
    filters,
    kind: KINDS.some((k) => k.id === x.kind) ? x.kind : "columns",
    compare: x.compare !== false,
    labels: obj(x.labels, (v) => !!str(v)),
    hidden: [...new Set((Array.isArray(x.hidden) ? x.hidden : []).filter((k) => typeof k === "string" && k.length <= 64))].slice(0, 50),
    merge: obj(x.merge, (v) => !!str(v)),
  };
}

// ---------- חישוב ----------

const showOf = (m) => ITEM_BY_ID[m]?.show || "count";
const valueOf = (m, { value, sum }) => (showOf(m) === "sum" ? sum : showOf(m) === "avg" ? (value ? Math.round((sum / value) * 10) / 10 : 0) : value);

export function formatValue(m, v) {
  if (showOf(m) === "sum") return formatMoney(v);
  return Number(v || 0).toLocaleString("he-IL", { maximumFractionDigits: 1 });
}

function deltaText(m, cur, prev) {
  if (prev === null || prev === undefined) return "";
  const d = Math.round((cur - prev) * 10) / 10;
  if (!d) return "כמו בתקופה הקודמת";
  return `${d > 0 ? "▲" : "▼"} ${formatValue(m, Math.abs(d))} ${d > 0 ? "יותר" : "פחות"} מהתקופה הקודמת`;
}

// הדוח המלא, באותה צורה שמסך התשובה מציג (answerOf): משפט, תמונה, מקרא וצד.
// prev — התקופה להשוואה (או null). מחזיר גם values: כל הערכים של הפיצול, לעריכת שם / איחוד / הסתרה.
export function buildCustom(ctx, period, spec, { prev = null, grain = "auto", yearStart = 1 } = {}) {
  const s = sanitizeSpec(spec);
  const series = s.metrics.map((m, i) => ({ metric: m, label: ITEM_BY_ID[m].label, color: PALETTE[i % PALETTE.length] }));
  const totals = s.metrics.map((m) => {
    const cur = measure(ctx, m, period);
    const before = prev ? measure(ctx, m, prev) : null;
    return { metric: m, value: valueOf(m, cur), prev: before ? valueOf(m, before) : null, ids: cur.ids };
  });

  let groups;
  let values = [];
  if (s.by === "time") {
    groups = measureSeries(ctx, s.metrics, period, grain, yearStart).map((b) => ({
      key: b.start, label: b.label,
      parts: series.map((x) => ({ label: x.label, color: x.color, value: valueOf(x.metric, b.values[x.metric]), ids: b.values[x.metric].ids })),
    }));
  } else if (s.by === "") {
    groups = series.map((x, i) => ({ key: x.metric, label: x.label, parts: [{ label: x.label, color: x.color, value: totals[i].value, ids: totals[i].ids }] }));
  } else {
    // לכל ערך: ספירה וסכום לכל מדד — כך שאיחוד ערכים מחשב נכון גם ממוצעים.
    const raw = new Map();
    s.metrics.forEach((m, i) => {
      for (const g of measure(ctx, m, period, { breakdown: s.by }).groups) {
        const r = raw.get(g.key) || raw.set(g.key, { key: g.key, label: g.label, per: s.metrics.map(() => ({ value: 0, sum: 0, ids: [] })) }).get(g.key);
        r.per[i] = { value: g.value, sum: g.sum, ids: g.ids };
      }
    });
    values = [...raw.values()].map((r) => ({ key: r.key, label: r.label, shown: s.labels[r.key] || r.label, group: s.merge[r.key] || "", hidden: s.hidden.includes(r.key) }));
    const merged = new Map();
    for (const r of raw.values()) {
      if (s.hidden.includes(r.key)) continue;
      const into = s.merge[r.key];
      const key = into ? `group:${into}` : r.key;
      const label = into || s.labels[r.key] || r.label;
      const m = merged.get(key) || merged.set(key, { key, label, per: s.metrics.map(() => ({ value: 0, sum: 0, ids: [] })) }).get(key);
      r.per.forEach((p, i) => { m.per[i].value += p.value; m.per[i].sum += p.sum; m.per[i].ids.push(...p.ids); });
    }
    groups = [...merged.values()].map((m) => ({
      key: m.key, label: m.label,
      parts: series.map((x, i) => ({ label: x.label, color: x.color, value: valueOf(x.metric, m.per[i]), ids: [...new Set(m.per[i].ids)] })),
    }));
    groups.sort((a, b) => (a.key === "") - (b.key === "") || b.parts[0].value - a.parts[0].value || a.label.localeCompare(b.label, "he"));
    groups = groups.slice(0, 20);
  }
  groups = groups.map((g) => ({ ...g, total: g.parts.reduce((t, p) => t + p.value, 0), ids: [...new Set(g.parts.flatMap((p) => p.ids))] }));

  const first = totals[0];
  const answer = `${ITEM_BY_ID[first.metric].label}: ${formatValue(first.metric, first.value)}`;
  const answerNote = s.compare && prev ? deltaText(first.metric, first.value, first.prev) : "";
  return {
    spec: s,
    title: s.metrics.map((m) => ITEM_BY_ID[m].label).join(" מול "),
    answer,
    answerNote,
    // כמה מדדים — זה ליד זה; מדד אחד — כרגיל. format: איך להציג ערך של חלק (לפי המדד שלו).
    sideBySide: s.metrics.length > 1,
    formats: Object.fromEntries(series.map((x) => [x.label, (v) => formatValue(x.metric, v)])),
    money: s.metrics.every((m) => showOf(m) === "sum"),
    // סכומים וממוצעים בעמודה אחת לא מתחברים — כל מדד מוצג בפני עצמו.
    visual: { kind: s.kind, groups, legend: series.map((x) => ({ label: x.label, color: x.color })) },
    side: {
      title: s.compare && prev ? "סיכום והשוואה" : "סיכום",
      rows: totals.map((t) => ({ label: ITEM_BY_ID[t.metric].label, value: formatValue(t.metric, t.value), note: s.compare && prev ? deltaText(t.metric, t.value, t.prev) : "", ids: t.ids })),
    },
    values,
    dims: dimsFor(s.metrics).map((d) => ({ id: d, label: DIM_LABEL(d) })),
  };
}

// ---------- דוחות מוכנים ----------
// אפשר לפתוח, לשנות ולשכפל ל״הדוחות שלי״.
const spec = (x) => sanitizeSpec({ ...EMPTY_SPEC, ...x });
// preset — באיזו תקופה הדוח נפתח (אם לא — התקופה שכבר בחורה).
export const READY_REPORTS = [
  { id: "closed_by_source", name: "מאיזה מקור מגיעות הפניות שנסגרות", spec: spec({ metrics: ["closed"], by: "source", kind: "rows" }) },
  { id: "cancelled_monthly", name: "ביטולים לפי חודש, מול התקופה הקודמת", preset: "this_year", spec: spec({ metrics: ["cancelled"], by: "time" }) },
  { id: "revenue_by_category_q", name: "הכנסות לפי סוג לקוח ברבעון", preset: "this_quarter", spec: spec({ metrics: ["revenue"], by: "category", kind: "rows" }) },
  { id: "inq_vs_held", name: "פניות מול הרצאות לפי חודש", spec: spec({ metrics: ["newInquiries", "held"], by: "time" }) },
  { id: "open_by_stage", name: "פניות פתוחות לפי שלב", spec: spec({ metrics: ["openNow"], by: "oppStage", kind: "rows", compare: false }) },
  { id: "returning", name: "לקוחות חדשים מול חוזרים", spec: spec({ metrics: ["newInquiries"], by: "returning", kind: "rows" }) },
  { id: "by_source", name: "פניות לפי מקור", spec: spec({ metrics: ["newInquiries", "closed"], by: "source", kind: "rows" }) },
  { id: "by_category", name: "פניות לפי סוג לקוח", spec: spec({ metrics: ["newInquiries", "closed"], by: "category", kind: "rows" }) },
  { id: "rating_by_lecturer", name: "דירוג המרצים במשובים", spec: spec({ metrics: ["rating"], by: "lecturer", kind: "rows" }) },
  { id: "response_time", name: "כמה מהר מרצים עונים", spec: spec({ metrics: ["responseHours"], by: "lecturer", kind: "rows" }) },
  { id: "held_by_lecturer", name: "איך ההרצאות מתחלקות בין המרצים", spec: spec({ metrics: ["held"], by: "lecturer", kind: "rows" }) },
  { id: "unpaid", name: "לקוחות שעוד לא שילמו", spec: spec({ metrics: ["unpaid"], by: "category", kind: "rows", compare: false }) },
  { id: "completed_monthly", name: "פניות שהושלמו לפי חודש", spec: spec({ metrics: ["closedPaid"], by: "time" }) },
  { id: "actions_by_actor", name: "מי עושה את העבודה במערכת", spec: spec({ metrics: ["actions"], by: "actor", kind: "rows" }) },
  { id: "answered_by", name: "מי תיעד את תשובות המרצים", spec: spec({ metrics: ["answers"], by: "answeredBy", kind: "rows" }) },
];
export const READY_BY_ID = Object.fromEntries(READY_REPORTS.map((r) => [r.id, r]));

