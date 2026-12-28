// ״דוח משלך״ — בונים דוח במשפט אחד: מה לספור, לפי מה לפצל, סינון, סוג גרף והשוואה.
// אותו מראה של מסך התשובה; כל שינוי מתעדכן מיד. ערכים בפיצול: שינוי שם, איחוד לקבוצה והסתרה.
import { useState } from "react";
import { ArrowRight, Plus, X, SlidersHorizontal, Star, Copy, Pencil, EyeOff, Eye } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GRAINS, CATALOG, ITEM_BY_ID, MAX_METRICS, KINDS, buildCustom, sanitizeSpec } from "@/lib/report-builder";
import { EMPTY_FILTERS } from "@/lib/reports";
import FilterBar from "./FilterBar";
import { Columns, Rows, Legend, SideBySide } from "./ReportVisuals";

const card = "rounded-[22px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]";
const chip = (on) =>
  `inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-semibold transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50"}`;
const label = "w-[92px] shrink-0 text-[14px] text-muted-foreground";

function MetricPicker({ selected, onPick, children, align = "start" }) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent dir="rtl" align={align} className="max-h-[420px] w-[320px] overflow-y-auto p-2">
        {CATALOG.map((g) => (
          <div key={g.title} className="mb-1">
            <p className="px-2 pb-1 pt-2 text-[12px] font-bold text-muted-foreground">{g.title}</p>
            {g.items.map((i) => (
              <button key={i.id} type="button" disabled={selected.includes(i.id)} onClick={() => onPick(i.id)} className="block w-full rounded-lg px-3 py-2 text-right text-[14px] font-semibold hover:bg-muted disabled:opacity-40">
                {i.label}
              </button>
            ))}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function ValueRow({ v, groups, onChange }) {
  const [name, setName] = useState(v.shown);
  const [group, setGroup] = useState(v.group);
  return (
    <li className={`flex items-center gap-2 py-2 ${v.hidden ? "opacity-50" : ""}`}>
      <span className="min-w-0 flex-1 truncate text-[14px]">
        {v.shown}
        {v.group && <span className="ms-1.5 rounded-full bg-accent px-2 py-0.5 text-[12px] font-semibold text-accent-foreground">{v.group}</span>}
      </span>
      <Popover>
        <PopoverTrigger asChild>
          <button type="button" aria-label={`עריכת ${v.shown}`} className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
        </PopoverTrigger>
        <PopoverContent dir="rtl" align="end" className="w-[260px] space-y-3 p-3">
          <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
            שם בדוח
            <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onBlur={() => onChange({ label: name.trim() && name.trim() !== v.label ? name.trim() : "" })} className="h-9 rounded-lg border border-border bg-background px-2 text-[14px] text-foreground" />
          </label>
          <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
            לאחד בקבוצה (אותו שם = אותה קבוצה)
            <input value={group} maxLength={60} list="report-value-groups" placeholder="למשל: חינוך" onChange={(e) => setGroup(e.target.value)} onBlur={() => onChange({ group: group.trim() })} className="h-9 rounded-lg border border-border bg-background px-2 text-[14px] text-foreground" />
            <datalist id="report-value-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
          </label>
          <p className="text-[12px] text-muted-foreground">השינוי נשמר כשיוצאים מהשדה.</p>
        </PopoverContent>
      </Popover>
      <button type="button" aria-label={v.hidden ? `הצגת ${v.shown}` : `הסתרת ${v.shown}`} onClick={() => onChange({ hidden: !v.hidden })} className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted">
        {v.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      </button>
    </li>
  );
}

// state = { custom: spec, name, savedId?, readyId? }
export default function CustomReportView({ ctxFor, period, prev, state, setState, yearStart, lecturers, open, onBack, onSave, onDuplicate }) {
  const spec = sanitizeSpec(state.custom);
  const r = buildCustom(ctxFor(spec), period, spec, { prev, yearStart });
  const set = (patch) => setState({ ...state, custom: sanitizeSpec({ ...spec, ...patch }) });
  const [name, setName] = useState(state.name || "");
  const activeFilters = Object.keys(EMPTY_FILTERS).filter((k) => spec.filters[k]).length;
  const groups = [...new Set(Object.values(spec.merge))];

  const editValue = (key, patch) => {
    const labels = { ...spec.labels };
    const merge = { ...spec.merge };
    let hidden = spec.hidden;
    if ("label" in patch) { if (patch.label) labels[key] = patch.label; else delete labels[key]; }
    if ("group" in patch) { if (patch.group) merge[key] = patch.group; else delete merge[key]; }
    if ("hidden" in patch) hidden = patch.hidden ? [...hidden, key] : hidden.filter((k) => k !== key);
    set({ labels, merge, hidden });
  };

  return (
    <section className="mt-6">
      <button type="button" onClick={onBack} className="no-print inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary">
        <ArrowRight className="h-4 w-4" /> כל השאלות
      </button>
      <h2 className="mt-3 text-[18px] font-semibold text-muted-foreground">{state.name || "דוח משלך"}</h2>
      <p className="mt-1 text-[26px] font-bold leading-snug md:text-[30px]">{r.answer}</p>
      {r.answerNote && <p className="mt-1 text-[15px] text-muted-foreground">{r.answerNote}</p>}

      <div className={`${card} no-print mt-5 space-y-3 p-4`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={label}>מה לספור</span>
          {spec.metrics.map((m, i) => (
            <span key={m} className="inline-flex h-9 items-center rounded-full border border-border bg-card text-[14px] font-semibold">
              <MetricPicker selected={spec.metrics} onPick={(id) => set({ metrics: spec.metrics.map((x, j) => (j === i ? id : x)) })}>
                <button type="button" className="inline-flex h-full items-center gap-1.5 ps-3.5 pe-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.visual.legend[i]?.color }} /> {ITEM_BY_ID[m].label} ▾
                </button>
              </MetricPicker>
              {spec.metrics.length > 1 && (
                <button type="button" aria-label={`הסרת ${ITEM_BY_ID[m].label}`} onClick={() => set({ metrics: spec.metrics.filter((x) => x !== m) })} className="me-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
              )}
            </span>
          ))}
          {spec.metrics.length < MAX_METRICS && (
            <MetricPicker selected={spec.metrics} onPick={(id) => set({ metrics: [...spec.metrics, id] })}>
              <button type="button" className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-border px-3 text-[14px] font-semibold hover:border-primary"><Plus className="h-4 w-4" /> עוד מדד להשוואה</button>
            </MetricPicker>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={label}>לפי</span>
          {r.dims.map((d) => <button key={d.id || "none"} type="button" onClick={() => set({ by: d.id })} className={chip(spec.by === d.id)}>{d.label}</button>)}
        </div>
        {spec.by === "time" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className={label}>כל</span>
            {GRAINS.map((g) => <button key={g.id} type="button" onClick={() => set({ grain: g.id })} className={chip(spec.grain === g.id)}>{g.label}</button>)}
            {r.splits.length > 0 && (
              <>
                <span className="ms-2 text-[14px] text-muted-foreground">ובתוך כל תקופה, לפי</span>
                <button type="button" onClick={() => set({ split: "" })} className={chip(!spec.split)}>בלי</button>
                {r.splits.map((d) => <button key={d.id} type="button" onClick={() => set({ split: d.id })} className={chip(spec.split === d.id)}>{d.label}</button>)}
              </>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className={label}>תצוגה</span>
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className={chip(activeFilters > 0)}><SlidersHorizontal className="h-4 w-4" /> {activeFilters ? `סינון (${activeFilters})` : "סינון"}</button>
            </PopoverTrigger>
            <PopoverContent dir="rtl" align="start" className="w-[340px] p-4">
              <p className="mb-2 text-[13px] text-muted-foreground">הסינון חל רק על הדוח הזה (בנוסף לסינון הכללי במסך).</p>
              <FilterBar filters={spec.filters} lecturers={lecturers} onChange={(f) => set({ filters: f })} />
            </PopoverContent>
          </Popover>
          <span className="flex items-center gap-1 rounded-full border border-border bg-muted/50 p-1">
            {KINDS.map((k) => (
              <button key={k.id} type="button" onClick={() => set({ kind: k.id })} className={`h-8 rounded-full px-3 text-[13px] font-semibold ${spec.kind === k.id ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{k.label}</button>
            ))}
          </span>
          <button type="button" aria-pressed={spec.compare} onClick={() => set({ compare: !spec.compare })} className={chip(spec.compare)}>השוואה לתקופה הקודמת</button>
          <span className="ms-auto flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <button type="button" className={chip(false)}><Star className="h-4 w-4" /> {state.savedId ? "שמירת השינויים" : "שמירה"}</button>
              </PopoverTrigger>
              <PopoverContent dir="rtl" align="end" className="w-[280px] p-3">
                <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave(name.trim(), spec, state.savedId); }} className="flex flex-col gap-2">
                  <label htmlFor="custom-report-name" className="text-[13px] text-muted-foreground">שם לדוח (יופיע ב״הדוחות שלי״)</label>
                  <input id="custom-report-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="למשל: פניות לפי מקור, רבעוני" className="h-9 rounded-lg border border-border bg-background px-2 text-[14px]" />
                  <button type="submit" disabled={!name.trim()} className="h-9 rounded-lg bg-primary text-[14px] font-semibold text-primary-foreground disabled:opacity-40">שמירה</button>
                </form>
              </PopoverContent>
            </Popover>
            {(state.savedId || state.readyId) && (
              <button type="button" onClick={() => onDuplicate(state.name || "דוח", spec)} className={chip(false)}><Copy className="h-4 w-4" /> שכפול</button>
            )}
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_300px]">
        <div className={`${card} p-5 md:p-6`}>
          {r.visual.legend.length > 1 && <div className="mb-3"><Legend items={r.visual.legend} /></div>}
          {r.sideBySide
            ? <SideBySide groups={r.visual.groups} kind={spec.kind} format={(p) => r.formats[p.label](p.value)} onOpen={open} />
            : spec.kind === "rows" ? <Rows groups={r.visual.groups} money={r.money} onOpen={open} /> : <Columns groups={r.visual.groups} money={r.money} onOpen={open} />}
          {r.notes.length > 0 && (
            <ul className="mt-4 space-y-1.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13.5px] text-amber-900">
              {r.notes.map((t) => <li key={t} className="flex gap-2"><span aria-hidden>ⓘ</span><span>{t}</span></li>)}
            </ul>
          )}
          <p className="mt-4 text-[13px] text-muted-foreground">לחיצה על חלק צבעוני פותחת את הפניות שמאחוריו.</p>
        </div>
        <aside className="flex flex-col gap-4">
          <div className={`${card} p-5`}>
            <h3 className="text-[16px] font-bold">{r.side.title}</h3>
            <ul className="mt-3 flex flex-col divide-y divide-border">
              {r.side.rows.map((x) => (
                <li key={x.label}>
                  <button type="button" disabled={!x.ids?.length} onClick={() => open(x.label, x.ids)} className="flex w-full flex-col py-2.5 text-right enabled:hover:text-primary">
                    <span className="flex w-full items-center justify-between gap-3 text-[15px]"><span>{x.label}</span><span className="font-bold tabular-nums">{x.value}</span></span>
                    {x.note && <span className="text-[12.5px] text-muted-foreground">{x.note}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {r.values.length > 0 && (
            <div className={`${card} no-print p-5`}>
              <h3 className="text-[16px] font-bold">הערכים בדוח</h3>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">✎ שינוי שם או איחוד לקבוצה · 👁 הסתרה</p>
              <ul className="mt-2 divide-y divide-border">
                {r.values.map((v) => <ValueRow key={`${v.key}:${v.shown}:${v.group}`} v={v} groups={groups} onChange={(p) => editValue(v.key, p)} />)}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
