import { useState } from "react";
import { Check, CheckCircle2, ChevronDown, Loader2 } from "lucide-react";
import { FIELDS, ASSIGN_ONLY_KEYS, isFilled, hasValues, requiredKeys } from "@/lib/inquiry";
import { FAMILIES } from "@/lib/inquiry-stages";
import { daysUntil } from "@/lib/next-action";
import { cn } from "@/lib/utils";
import { SIDE_CARD } from "./ChecklistGroup";
import ClientValuesEditor from "./ClientValuesEditor";
import FieldInput from "./FieldInput";
import CallMissed from "./CallMissed";

const VALUES = "valueIds";
const CLOSED_KEY = "inquiry-call-closed";
const wasClosed = () => { try { return localStorage.getItem(CLOSED_KEY) === "1"; } catch { return false; } };
const PLACEHOLDER = { fee: "₪", participants: "כמה בערך", audience: "מי יהיה בקהל" };
const dmy = (v) => String(v).split("-").reverse().join("/");
const show = (f, form) => {
  const v = String(form[f.key]).trim();
  if (f.type === "date") return dmy(v);
  if (f.type === "number") return `₪${v}`;
  if (f.key === "format") return v === "virtual" ? "וירטואלי" : "פיזי";
  if (f.key === "participants") return `${v} משתתפים`;
  return v;
};

// שלב 1: ״מה לברר בשיחה״ — רק מה שחסר, וממלאים במקום תוך כדי השיחה. אותו טופס ואותה שמירה כמו בפרטי ההזמנה.
// פרט שמולא כאן נשאר מוצג עד היציאה מהפנייה, כדי שלא ייעלם תוך כדי הקלדה.
// הכותרת מכווצת את הכרטיס לשורה אחת, כדי שהמרצים יהיו מול העיניים; הבחירה נזכרת במחשב הזה.
// onCommit(delay) — שמירה אוטומטית. savedDate — המועד השמור, לזיהוי מועד שעבר.
export default function CallPrep({ opportunityId, form, confirmed, excluded, skip, errors, set, onCommit, onVerify, dirty, busy, savedDate }) {
  const pastDate = !!savedDate && form.date === savedDate && daysUntil(savedDate) < 0;
  const required = requiredKeys(form);
  const before = FIELDS.filter((f) => required.includes(f.key) && f.key !== "customerType" && !skip.includes(f.key));
  const later = FIELDS.filter((f) => ASSIGN_ONLY_KEYS.includes(f.key));
  const isOpen = (key) => (key === VALUES ? !hasValues(form) : !isFilled(form, key) || (key === "date" && pastDate));
  const [asked, setAsked] = useState(() => [...before, ...later].map((f) => f.key).concat(VALUES).filter(isOpen));
  const [open, setOpen] = useState(() => !wasClosed());
  const toggle = () => {
    try { localStorage.setItem(CLOSED_KEY, open ? "1" : "0"); } catch { /* בלי זיכרון — רק לביקור הזה */ }
    setOpen(!open);
  };
  const visible = (key) => asked.includes(key) || isOpen(key);
  const keep = (key) => setAsked((a) => (a.includes(key) ? a : [...a, key]));

  const beforeShown = before.filter((f) => visible(f.key));
  const laterShown = later.filter((f) => visible(f.key));
  const valuesShown = visible(VALUES);
  const left = [...before, ...later].map((f) => f.key).concat(VALUES).filter(isOpen).length;
  // מה שהגיע מהטופס ועוד לא אומת — אותם פרטים שמסומנים ״לאימות״ בפרטי ההזמנה.
  const toVerify = [...before, ...later].filter((f) => !visible(f.key) && !excluded.includes(f.key) && !confirmed.includes(f.key));

  const field = (f) => {
    const id = `call-${f.key}`;
    const error = errors[f.key];
    const choice = f.type === "choice";
    return (
      <div key={f.key} className="min-w-0 space-y-1" onFocus={() => keep(f.key)}>
        {choice ? <span className="block text-[14px] font-semibold">{f.label}</span> : <label htmlFor={id} className="block text-[14px] font-semibold">{f.label}</label>}
        {choice ? (
          <FieldInput field={f} value={form[f.key]} onChange={(v) => { set(f.key, v); onCommit(800); }} invalid={!!error} />
        ) : (
          <input
            id={id}
            type={f.type === "textarea" ? "text" : f.type || "text"}
            min={f.type === "number" ? 0 : undefined}
            dir={f.key === "phone" || f.key === "email" ? "ltr" : undefined}
            value={form[f.key]}
            placeholder={PLACEHOLDER[f.key] || f.placeholder}
            onChange={(e) => set(f.key, e.target.value)}
            onBlur={() => dirty && onCommit(300)}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="held-input w-full min-w-0 text-right"
          />
        )}
        {error && <p id={`${id}-error`} className="text-[12.5px] font-medium text-destructive">{error}</p>}
      </div>
    );
  };
  const part = (title, fields, extra) => (fields.length > 0 || extra) && (
    <div className="space-y-2.5">
      <h3 className="text-[13px] font-semibold text-muted-foreground">{title}</h3>
      {fields.length > 0 && <div className="grid grid-cols-2 gap-x-4 gap-y-3">{fields.map(field)}</div>}
      {extra}
    </div>
  );

  return (
    <section aria-labelledby="call-heading" className={cn(SIDE_CARD, "px-5 py-3", open && "space-y-4 pb-4")}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="call-heading" className={cn("text-[17px] font-bold", FAMILIES.sales.text)}>
          <button type="button" onClick={toggle} aria-expanded={open} aria-controls="call-body" className="flex min-h-9 items-center gap-2 text-right">
            <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200", !open && "-rotate-90")} aria-hidden="true" /> מה לברר בשיחה
          </button>
        </h2>
        {left > 0
          ? <span className="text-[13px] tabular-nums text-muted-foreground">{left === 1 ? "נשאר פרט אחד" : `נשארו ${left}`}</span>
          : <span className="flex items-center gap-1.5 text-[13px] font-semibold text-signal-ok"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> כל הפרטים מלאים</span>}
      </div>

      {pastDate && (
        <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[14px] font-semibold text-destructive">
          המועד <span dir="ltr">{dmy(savedDate)}</span> עבר. צריך לסכם מועד חדש.
        </p>
      )}

      {open && <div id="call-body" className="space-y-4">
      {part("צריך לפני הפנייה למרצים", beforeShown, valuesShown && (
        <div className="space-y-1.5" onFocus={() => keep(VALUES)}>
          <span className="block text-[14px] font-semibold">ערכים חשובים ללקוח</span>
          <ClientValuesEditor value={form.valueIds} onChange={(v) => { keep(VALUES); set(VALUES, v); onCommit(800); }} />
          {errors[VALUES] && <p className="text-[12.5px] font-medium text-destructive">{errors[VALUES]}</p>}
        </div>
      ))}
      {part("אפשר להשלים גם אחר כך", laterShown)}

      {toVerify.length > 0 && (
        <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3.5">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <h3 className="text-[14px] font-semibold">לוודא מה שכבר רשום</h3>
            <p className="text-[14px] text-muted-foreground">
              {toVerify.map((f, i) => <span key={f.key} title={f.label}>{i > 0 && " · "}<bdi>{show(f, form)}</bdi></span>)}
            </p>
          </div>
          <button type="button" onClick={() => onVerify(toVerify.map((f) => f.key))} disabled={!!busy} className="btn-ghost h-9 shrink-0 px-4 text-[13.5px]">
            {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" aria-hidden="true" />} הכול נכון
          </button>
        </div>
      )}

      <CallMissed opportunityId={opportunityId} />
      </div>}
    </section>
  );
}
