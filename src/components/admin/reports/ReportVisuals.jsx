// התמונות של מסך הדוחות: עמודות, פסים ומשפך, ועוד ציורים קטנים לכרטיסי השאלות.
// כל חלק צבעוני שאפשר ללחוץ עליו פותח את הפניות שמאחוריו.
import { formatMoney } from "@/lib/reports";

const num = (v, money) => (money ? formatMoney(v) : Number(v || 0).toLocaleString("he-IL"));
const partTitle = (g, p, money) => `${g.label} · ${p.label}: ${num(p.value, money)}`;

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} /> {i.label}
        </span>
      ))}
    </div>
  );
}

// עמודות: כל קבוצה עמודה אחת, החלקים זה על גבי זה.
export function Columns({ groups, money, onOpen }) {
  const max = Math.max(1, ...groups.map((g) => g.total));
  if (!groups.some((g) => g.total)) return <Empty />;
  return (
    <div className="flex h-[260px] items-end gap-2 border-b border-border pb-0 pt-6" role="list">
      {groups.map((g) => (
        <div key={g.key} role="listitem" className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[13px] font-bold">{g.total ? num(g.total, money) : ""}</span>
          <div className="flex w-full max-w-[56px] flex-col-reverse overflow-hidden rounded-t-[10px]" style={{ height: `${(g.total / max) * 200}px` }}>
            {g.parts.filter((p) => p.value).map((p) => (
              <button
                key={p.label}
                type="button"
                title={partTitle(g, p, money)}
                aria-label={partTitle(g, p, money)}
                disabled={!onOpen}
                onClick={() => onOpen?.(`${g.label} · ${p.label}`, p.ids, p.answers)}
                className="w-full transition-opacity hover:opacity-80"
                style={{ flexGrow: p.value, background: p.color }}
              />
            ))}
          </div>
          <span className="w-full truncate pb-1 text-center text-[12px] text-muted-foreground">{g.label}</span>
        </div>
      ))}
    </div>
  );
}

// מדדים שונים זה ליד זה (לא אחד על השני): ״פניות שנכנסו״ ו״נסגרו״ לא מתחברים לסכום אחד.
export function SideBySide({ groups, kind, format, onOpen }) {
  const max = Math.max(1, ...groups.flatMap((g) => g.parts.map((p) => p.value)));
  if (!groups.some((g) => g.parts.some((p) => p.value))) return <Empty />;
  const bar = (g, p, style, cls) => (
    <button
      key={p.label}
      type="button"
      title={`${g.label} · ${p.label}: ${format(p)}`}
      aria-label={`${g.label} · ${p.label}: ${format(p)}`}
      disabled={!onOpen || !p.value}
      onClick={() => onOpen?.(`${g.label} · ${p.label}`, p.ids, p.answers)}
      className={`transition-opacity hover:opacity-80 ${cls}`}
      style={{ background: p.color, ...style }}
    />
  );
  if (kind === "rows") {
    return (
      <ul className="flex flex-col gap-4">
        {groups.map((g) => (
          <li key={g.key} className="grid grid-cols-[minmax(80px,220px)_1fr] items-center gap-3">
            <span className="truncate text-[15px] font-semibold">{g.label}</span>
            <div className="flex flex-col gap-1">
              {g.parts.map((p) => (
                <div key={p.label} className="flex items-center gap-2">
                  {bar(g, p, { width: `${Math.max(p.value ? 2 : 0, (p.value / max) * 100)}%` }, "h-3.5 rounded-full")}
                  <span className="text-[12.5px] font-bold tabular-nums">{format(p)}</span>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="flex h-[260px] items-end gap-3 border-b border-border pt-6" role="list">
      {groups.map((g) => (
        <div key={g.key} role="listitem" className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <div className="flex w-full max-w-[72px] items-end justify-center gap-[3px]">
            {g.parts.map((p) => (
              <div key={p.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-0.5">
                <span className="text-[11px] font-bold tabular-nums">{p.value ? format(p) : ""}</span>
                {bar(g, p, { height: `${(p.value / max) * 190}px` }, "w-full rounded-t-[6px]")}
              </div>
            ))}
          </div>
          <span className="w-full truncate pb-1 text-center text-[12px] text-muted-foreground">{g.label}</span>
        </div>
      ))}
    </div>
  );
}

// פסים: שורה לכל קבוצה, עם פס מחולק לפי החלקים.
export function Rows({ groups, money, onOpen }) {
  const max = Math.max(1, ...groups.map((g) => g.total));
  if (!groups.some((g) => g.total)) return <Empty />;
  return (
    <ul className="flex flex-col gap-3">
      {groups.map((g) => (
        <li key={g.key} className="grid grid-cols-[minmax(80px,220px)_1fr_auto] items-center gap-3">
          <span className="truncate text-[15px] font-semibold">{g.label}</span>
          <div className="flex h-7 overflow-hidden rounded-full bg-muted/60">
            <div className="flex h-full" style={{ width: `${Math.max(4, (g.total / max) * 100)}%` }}>
              {g.parts.filter((p) => p.value).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  title={partTitle(g, p, money)}
                  aria-label={partTitle(g, p, money)}
                  disabled={!onOpen}
                  onClick={() => onOpen?.(`${g.label} · ${p.label}`, p.ids, p.answers)}
                  className="h-full transition-opacity hover:opacity-80"
                  style={{ flexGrow: p.value, background: p.color }}
                />
              ))}
            </div>
          </div>
          <span className="min-w-[36px] text-left text-[15px] font-bold tabular-nums">{num(g.total, money)}</span>
        </li>
      ))}
    </ul>
  );
}

// משפך: כמה נכנסו, מתוכן כמה נסגרו, מתוכן כמה התקיימו. "לא יצאו לפועל" מוצג בצד.
export function Funnel({ steps, onOpen }) {
  const main = steps.filter((s) => !s.aside);
  const top = Math.max(1, main[0]?.value || 0);
  if (!main[0]?.value) return <Empty />;
  return (
    <div className="flex flex-col gap-2.5">
      {main.map((s, i) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onOpen?.(s.label, s.ids)}
          className="group flex items-center gap-3 text-right"
          aria-label={`${s.label}: ${s.value}`}
        >
          <span className="w-[88px] shrink-0 text-[15px] font-semibold">{s.label}</span>
          <span className="flex h-11 flex-1 items-center">
            <span
              className="flex h-full items-center justify-end rounded-[12px] px-3 text-[16px] font-bold text-white transition-opacity group-hover:opacity-85"
              style={{ width: `${Math.max(8, (s.value / top) * 100)}%`, background: s.color }}
            >
              {s.value.toLocaleString("he-IL")}
            </span>
          </span>
          <span className="w-[48px] shrink-0 text-left text-[13px] text-muted-foreground">{i ? `${Math.round((s.value / top) * 100)}%` : ""}</span>
        </button>
      ))}
    </div>
  );
}

function Empty() {
  return <p className="py-12 text-center text-[15px] text-muted-foreground">אין נתונים בתקופה הזו</p>;
}

// ---------- ציורים קטנים לכרטיסים ----------

export function Sparkline({ values, color = "#00717a" }) {
  const max = Math.max(1, ...values);
  if (values.length < 2) return null;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${36 - (v / max) * 32}`).join(" ");
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-10 w-full" aria-hidden="true" style={{ transform: "scaleX(-1)" }}>
      <polyline points={`0,40 ${pts} 100,40`} fill={color} fillOpacity="0.12" stroke="none" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export function SplitBar({ parts }) {
  const total = parts.reduce((t, p) => t + p.value, 0);
  return (
    <div className="flex h-3 overflow-hidden rounded-full bg-muted/70">
      {total > 0 && parts.filter((p) => p.value).map((p) => <span key={p.label} style={{ flexGrow: p.value, background: p.color }} />)}
    </div>
  );
}

export function MiniFunnel({ steps }) {
  const top = Math.max(1, steps[0]?.value || 0);
  return (
    <div className="flex flex-col gap-1">
      {steps.map((s) => (
        <div key={s.key} className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <span className="h-2.5 rounded-full" style={{ width: `${Math.max(4, (s.value / top) * 70)}%`, background: s.color }} />
          {s.label} {s.value.toLocaleString("he-IL")}
        </div>
      ))}
    </div>
  );
}
