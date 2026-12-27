import { ArrowLeft, ArrowRight, X, HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatHours } from "@/lib/reports";

// כפתורי מצב העריכה של כרטיס: הזזה והסתרה.
export function EditControls({ label, onMove, onHide, first, last }) {
  const b = "flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-primary disabled:opacity-30";
  return (
    <div className="absolute left-2 top-2 z-10 flex gap-1">
      <button type="button" className={b} aria-label={`הזזת ${label} קדימה`} disabled={first} onClick={() => onMove(-1)}><ArrowRight className="h-4 w-4" /></button>
      <button type="button" className={b} aria-label={`הזזת ${label} אחורה`} disabled={last} onClick={() => onMove(1)}><ArrowLeft className="h-4 w-4" /></button>
      <button type="button" className={b} aria-label={`הסתרת ${label}`} onClick={onHide}><X className="h-4 w-4" /></button>
    </div>
  );
}

const TONE = { good: "text-emerald-700", bad: "text-red-700", same: "text-muted-foreground" };

// מספר מרכזי. לחיצה פותחת את הפניות שמאחוריו.
export function KpiCard({ label, value, help, deltaText, tone, note, onOpen, editing, edit }) {
  return (
    <div className={`surface-card relative flex min-w-0 flex-col ${editing ? "outline-dashed outline-2 outline-offset-2 outline-primary/40" : ""}`}>
      {editing && <EditControls label={label} {...edit} />}
      <button type="button" onClick={onOpen} disabled={editing} className="flex flex-1 flex-col gap-1.5 rounded-2xl p-5 text-right transition-colors enabled:hover:bg-accent/40">
        <span className="flex items-center gap-1.5 text-[15px] text-muted-foreground">
          {label}
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} aria-label={`מה זה: ${help}`} className="inline-flex"><HelpCircle className="h-4 w-4" /></span>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[260px] text-right" dir="rtl">{help}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </span>
        <span className="text-[36px] font-bold leading-tight text-foreground">{value}</span>
        {deltaText && <span className={`text-[14px] font-semibold ${TONE[tone] || TONE.same}`}>{deltaText}</span>}
        {note && <span className="text-[13px] text-muted-foreground">{note}</span>}
        {!editing && <span className="mt-auto pt-1 text-[13px] font-semibold text-primary">לרשימת הפניות ←</span>}
      </button>
    </div>
  );
}

export function Section({ title, subtitle, editing, edit, wide, full, children }) {
  return (
    <section className={`surface-card relative flex min-w-0 flex-col gap-3 p-5 ${full ? "lg:col-span-3" : wide ? "lg:col-span-2" : ""} ${editing ? "outline-dashed outline-2 outline-offset-2 outline-primary/40" : ""}`}>
      {editing && <EditControls label={title} {...edit} />}
      <div>
        <h2 className="text-[19px] font-bold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[14px] text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ children }) => <p className="rounded-xl bg-muted/60 px-4 py-6 text-center text-[14px] text-muted-foreground">{children}</p>;

// גרף עמודות: הרצאות שהתקיימו, ומעליהן (בגוון בהיר) הרצאות שמתוכננות. לחיצה על עמודה פותחת את ההרצאות.
export function TrendChart({ series, onOpen }) {
  const max = Math.max(1, ...series.map((b) => b.held + b.planned));
  if (!series.some((b) => b.held + b.planned)) return <Empty>אין הרצאות בתקופה הזו</Empty>;
  const hasPlanned = series.some((b) => b.planned);
  return (
    <div>
      <div className="flex gap-4 pb-2 text-[13px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-primary" />התקיימו</span>
        {hasPlanned && <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-primary/30" />מתוכננות</span>}
      </div>
      <div className="overflow-x-auto">
        <div className="flex h-[220px] min-w-full items-end gap-2 border-b border-border" style={{ minWidth: series.length * 34 }}>
          {series.map((b) => (
            <button
              key={b.start}
              type="button"
              onClick={() => onOpen(b)}
              disabled={!b.held && !b.planned}
              aria-label={`${b.label}: ${b.held} התקיימו${b.planned ? `, ${b.planned} מתוכננות` : ""}`}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="text-[12px] font-bold text-foreground">{b.held + b.planned || ""}</span>
              <span className="flex w-[70%] max-w-[34px] flex-col overflow-hidden rounded-t-md group-enabled:group-hover:opacity-80" style={{ height: `${((b.held + b.planned) / max) * 85}%` }}>
                <span className="bg-primary/30" style={{ flex: b.planned }} />
                <span className="bg-primary" style={{ flex: b.held }} />
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-2 pt-1.5 text-[12px] text-muted-foreground" style={{ minWidth: series.length * 34 }}>
          {series.map((b) => <span key={b.start} className="flex-1 text-center">{b.label}</span>)}
        </div>
      </div>
    </div>
  );
}

export function BarList({ rows, color = "bg-primary", empty, onOpen }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <li key={r.key}>
          <button type="button" onClick={() => onOpen(r)} className="flex w-full flex-col gap-1 rounded-lg p-1 text-right hover:bg-muted/60">
            <span className="flex w-full justify-between text-[15px]"><span>{r.label}</span><b>{r.value}</b></span>
            <span className="block h-2.5 w-full rounded-full bg-muted"><span className={`block h-2.5 rounded-full ${color}`} style={{ width: `${(r.value / max) * 100}%` }} /></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function LecturersTable({ rows, onOpen }) {
  if (!rows.length) return <Empty>לא נשלחו בקשות ולא התקיימו הרצאות בתקופה הזו</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-[15px]">
        <thead>
          <tr className="border-b border-border text-right text-[13px] text-muted-foreground">
            <th scope="col" className="py-2 pe-2 font-semibold">מרצה</th>
            <th scope="col" className="py-2 pe-2 font-semibold">אישרו מתוך הבקשות</th>
            <th scope="col" className="py-2 pe-2 font-semibold">עונים בדרך כלל תוך</th>
            <th scope="col" className="py-2 pe-2 font-semibold">הרצאות שהתקיימו</th>
            <th scope="col" className="py-2 font-semibold">דירוג ממוצע</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/70 last:border-0">
              <th scope="row" className="py-2.5 pe-2 text-right font-bold">{r.name}</th>
              <td className="py-2.5 pe-2">{r.sent ? `${r.approved} מתוך ${r.sent}` : "—"}{r.waiting ? <span className="text-[13px] text-muted-foreground"> · {r.waiting} עוד לא ענו</span> : null}</td>
              <td className="py-2.5 pe-2">{formatHours(r.responseHours)}</td>
              <td className="py-2.5 pe-2">
                {r.held ? <button type="button" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={() => onOpen(r)}>{r.held}</button> : "0"}
              </td>
              <td className="py-2.5">{r.rating ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// גרף עמודות לכמה מדדים זה לצד זה (למשל: פניות שנכנסו / נסגרו / לא יצאו לפועל). לחיצה על עמודה פותחת את הרשומות.
export function GroupedBars({ series, metrics, onOpen, empty = "אין נתונים בתקופה הזו" }) {
  const max = Math.max(1, ...series.flatMap((b) => metrics.map((m) => b.values[m.id].value)));
  if (!series.some((b) => metrics.some((m) => b.values[m.id].value))) return <Empty>{empty}</Empty>;
  const width = Math.max(34, metrics.length * 22 + 14);
  return (
    <div>
      <div className="flex flex-wrap gap-4 pb-2 text-[13px] text-muted-foreground">
        {metrics.map((m) => <span key={m.id} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded-sm ${m.color}`} />{m.label}</span>)}
      </div>
      <div className="overflow-x-auto">
        <div className="flex h-[220px] items-end gap-3 border-b border-border" style={{ minWidth: series.length * width }}>
          {series.map((b) => (
            <div key={b.start} className="flex h-full flex-1 items-end justify-center gap-1">
              {metrics.map((m) => {
                const v = b.values[m.id];
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!v.value}
                    onClick={() => onOpen(b, m)}
                    aria-label={`${b.label} · ${m.label}: ${v.value}`}
                    className="group flex h-full w-full max-w-[22px] flex-col items-center justify-end gap-0.5"
                  >
                    <span className="text-[11px] font-bold text-foreground">{v.value || ""}</span>
                    <span className={`block w-full rounded-t-md ${m.color} group-enabled:group-hover:opacity-80`} style={{ height: `${(v.value / max) * 85}%` }} />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex gap-3 pt-1.5 text-[12px] text-muted-foreground" style={{ minWidth: series.length * width }}>
          {series.map((b) => <span key={b.start} className="flex-1 text-center">{b.label}</span>)}
        </div>
      </div>
    </div>
  );
}

// מספר עם ״מתוך״ — למשל 7 בוטלו מתוך 33 שתוכננו. לחיצה פותחת את הרשומות.
export function StatTile({ label, value, of, note, tone, onOpen, since, money }) {
  const color = tone === "bad" ? "text-rose-700" : tone === "good" ? "text-emerald-700" : "text-foreground";
  return (
    <button type="button" onClick={onOpen} disabled={!onOpen || !value} className="surface-card disabled:cursor-default flex min-w-0 flex-col gap-1 p-5 text-right transition-colors enabled:hover:bg-accent/40">
      <span className="text-[15px] text-muted-foreground">{label}</span>
      <span className={`text-[34px] font-bold leading-tight ${color}`}>{money ? `₪${Number(value || 0).toLocaleString("he-IL")}` : Number(value || 0).toLocaleString("he-IL")}</span>
      {of && <span className="text-[14px] font-semibold text-foreground/80">{of}</span>}
      {note && <span className="text-[13px] text-muted-foreground">{note}</span>}
      {since && <span className="text-[12px] text-muted-foreground">נספר מ־{since}</span>}
    </button>
  );
}

const ANSWER_COLS = [
  { id: "asked", label: "נשאלו" },
  { id: "available", label: "יכלו" },
  { id: "unavailable", label: "לא יכלו" },
  { id: "noReply", label: "לא ענו" },
  { id: "altProposed", label: "הציעו מועד אחר" },
  { id: "withdrawals", label: "חזרו בהם" },
  { id: "held", label: "הרצאות שהתקיימו" },
];

// טבלת מרצים: כמה נשאלו, מה ענו, ומה קרה אחר כך. כל מספר פותח את הפניות. שורת סיכום בסוף.
export function AnswersTable({ table, onOpen }) {
  if (!table.rows.length) return <Empty>לא נשלחו בקשות זמינות ולא התקיימו הרצאות בתקופה הזו</Empty>;
  const cell = (r, c, bold) => {
    const v = r[c.id];
    const share = c.id !== "asked" && c.id !== "held" && r.asked.value ? Math.round((v.value / r.asked.value) * 100) : null;
    return (
      <td key={c.id} className={`py-2.5 pe-3 ${bold ? "font-bold" : ""}`}>
        {v.value ? (
          <button type="button" className="font-semibold text-primary underline-offset-2 hover:underline" onClick={() => onOpen(r, c)}>{v.value}</button>
        ) : "0"}
        {share !== null && v.value > 0 && ["available", "unavailable", "noReply"].includes(c.id) && <span className="text-[12px] text-muted-foreground"> ({share}%)</span>}
      </td>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-[15px]">
        <thead>
          <tr className="border-b border-border text-right text-[13px] text-muted-foreground">
            <th scope="col" className="py-2 pe-3 font-semibold">מרצה</th>
            {ANSWER_COLS.map((c) => <th key={c.id} scope="col" className="py-2 pe-3 font-semibold">{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={r.id} className="border-b border-border/70">
              <th scope="row" className="py-2.5 pe-3 text-right font-bold">{r.name}</th>
              {ANSWER_COLS.map((c) => cell(r, c))}
            </tr>
          ))}
          <tr className="bg-muted/50">
            <th scope="row" className="py-2.5 pe-3 text-right font-bold">{table.total.name}</th>
            {ANSWER_COLS.map((c) => cell(table.total, c, true))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
